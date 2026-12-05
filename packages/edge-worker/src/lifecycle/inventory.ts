import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { open, stat } from "node:fs/promises";
import { z } from "zod";

const MAX_REGISTRY_BYTES = 1024 * 1024;
const MAX_DOCKER_BYTES = 2 * 1024 * 1024;
const DOCKER_TIMEOUT_MS = 5000;
const RegistryEntry = z
	.object({
		path: z.string().startsWith("/"),
		branch: z.string().min(1),
		slot: z.number().int().nonnegative(),
		backend: z.literal("docker"),
		db_name: z.string().min(1),
		lifecycle: z.string().optional(),
	})
	.passthrough();
const Container = z.object({
	Id: z.string(),
	State: z.string(),
	Labels: z.record(z.string(), z.string()),
});
export type StandContainer = z.infer<typeof Container>;
export type StandEntry = z.infer<typeof RegistryEntry>;

export async function inspectStands(registryPath: string) {
	const [registry, containers] = await Promise.all([
		readStandRegistry(registryPath),
		readStandContainers(),
	]);
	const snapshot = projectStandInventory(registry, containers);
	const stands = await Promise.all(
		snapshot.stands.map(async (stand) => ({
			...stand,
			workspace: await workspaceState(stand.path),
		})),
	);
	return { ...snapshot, stands, checkedAt: new Date().toISOString() };
}

export async function readStandRegistry(
	path: string,
): Promise<Record<string, StandEntry>> {
	const file = await open(path, "r");
	try {
		const bytes = Buffer.alloc(MAX_REGISTRY_BYTES + 1);
		const { bytesRead } = await file.read(bytes, 0, bytes.length, 0);
		if (bytesRead > MAX_REGISTRY_BYTES) {
			throw new Error("Stand registry exceeds limit");
		}
		return z
			.record(z.string(), RegistryEntry)
			.parse(JSON.parse(bytes.subarray(0, bytesRead).toString("utf8")));
	} finally {
		await file.close();
	}
}

export function projectStandInventory(
	registry: Record<string, StandEntry>,
	containers: StandContainer[],
) {
	const stands = Object.entries(registry).map(([slug, entry]) => {
		const conflicts = Object.entries(registry)
			.filter(
				([otherSlug, other]) =>
					otherSlug !== slug &&
					(other.slot === entry.slot || other.path === entry.path),
			)
			.map(([otherSlug]) => otherSlug);
		return {
			slug,
			path: entry.path,
			slot: entry.slot,
			revision: standRevision(entry),
			lifecycle: entry.lifecycle,
			conflicts,
			mutable: entry.slot > 0 && conflicts.length === 0 && !entry.lifecycle,
			containers: containers.filter(
				(container) =>
					container.Labels["com.docker.compose.project"] ===
					`console-${entry.slot}`,
			),
		};
	});
	const registered = new Set(stands.map((stand) => `console-${stand.slot}`));
	const orphans = containers.filter((container) => {
		const project = container.Labels["com.docker.compose.project"] ?? "";
		return /^console-[1-9][0-9]*$/.test(project) && !registered.has(project);
	});
	return { stands, orphans };
}

export function standRevision(entry: StandEntry): string {
	return createHash("sha256")
		.update(
			JSON.stringify([
				entry.path,
				entry.branch,
				entry.slot,
				entry.db_name,
				entry.lifecycle ?? null,
				entry.backend,
			]),
		)
		.digest("hex");
}

async function workspaceState(
	path: string,
): Promise<"present" | "missing" | "not-directory"> {
	try {
		return (await stat(path)).isDirectory() ? "present" : "not-directory";
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return "missing";
		}
		throw error;
	}
}

async function readStandContainers(): Promise<StandContainer[]> {
	const output = await new Promise<string>((resolve, reject) => {
		execFile(
			"curl",
			[
				"--disable",
				"--noproxy",
				"*",
				"--silent",
				"--show-error",
				"--fail",
				"--max-time",
				"3",
				"--unix-socket",
				"/var/run/docker.sock",
				"http://localhost/v1.47/containers/json?all=1",
			],
			{ timeout: DOCKER_TIMEOUT_MS, maxBuffer: MAX_DOCKER_BYTES },
			(error, stdout) => {
				if (error) {
					reject(error);
				} else {
					resolve(stdout);
				}
			},
		);
	});
	return z.array(Container).parse(JSON.parse(output));
}
