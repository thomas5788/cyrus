import { timingSafeEqual } from "node:crypto";
import { mkdir, readFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { inspectStands } from "./inventory.js";
import { OperationJournal, StandRequest } from "./operations.js";
import { acquireLifecycleWriter, StandLifecycle } from "./service.js";

const Configuration = z
	.object({
		consoleRoot: z.string().startsWith("/"),
		tokenFile: z.string().startsWith("/"),
		registryPath: z.string().startsWith("/"),
	})
	.strict();
const MAX_REQUEST_BYTES = 2048;

export async function registerStandLifecycle(
	app: FastifyInstance,
	cyrusHome: string,
): Promise<void> {
	let configuration: string;
	try {
		configuration = await readFile(join(cyrusHome, "lifecycle.json"), "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return;
		}
		throw error;
	}
	const config = Configuration.parse(JSON.parse(configuration));
	const token = (await readFile(config.tokenFile, "utf8")).trim();
	if (Buffer.byteLength(token) < 32) {
		throw new Error("Lifecycle credential must contain at least 32 bytes");
	}
	const directory = join(cyrusHome, "state", "lifecycle");
	await mkdir(directory, { recursive: true, mode: 0o700 });
	const release = await acquireLifecycleWriter(directory);
	const journal = await OperationJournal.load(directory);
	app.addHook("onClose", async () => {
		await release();
		await unlink(join(directory, "writer.lock"));
	});
	const service = new StandLifecycle({
		journal,
		consoleRoot: config.consoleRoot,
	});
	mountLifecycleRoutes(app, {
		service,
		journal,
		token,
		registryPath: config.registryPath,
	});
}

export function mountLifecycleRoutes(
	app: FastifyInstance,
	options: {
		service: StandLifecycle;
		journal: OperationJournal;
		token: string;
		registryPath: string;
	},
): void {
	app.register(
		async (routes) => {
			routes.addHook("onRequest", async (request, reply) => {
				if (!authorized(request.headers.authorization, options.token)) {
					return reply.code(401).send({ error: "unauthorized" });
				}
			});
			routes.get("/stands", async (_request, reply) => {
				try {
					return await inspectStands(options.registryPath);
				} catch (error) {
					_request.log.error(error);
					return reply.code(503).send({ error: "inventory-unavailable" });
				}
			});
			routes.get<{ Params: { operationId: string } }>(
				"/operations/:operationId",
				async (request, reply) => {
					const operation = options.journal.get(request.params.operationId);
					return operation
						? reply.send(operation)
						: reply.code(404).send({ error: "operation-not-found" });
				},
			);
			routes.post(
				"/operations",
				{ bodyLimit: MAX_REQUEST_BYTES },
				async (request, reply) => {
					const parsed = StandRequest.safeParse(request.body);
					if (!parsed.success) {
						return reply.code(400).send({ error: "invalid-request" });
					}
					try {
						return await options.service.execute(parsed.data);
					} catch (error) {
						request.log.error(error);
						const operation = options.journal.get(parsed.data.operationId);
						return reply
							.code(409)
							.send({ error: "operation-not-confirmed", operation });
					}
				},
			);
		},
		{ prefix: "/api/lifecycle" },
	);
}

function authorized(header: string | undefined, token: string): boolean {
	const actual = Buffer.from(header ?? "");
	const expected = Buffer.from(`Bearer ${token}`);
	return actual.length === expected.length && timingSafeEqual(actual, expected);
}
