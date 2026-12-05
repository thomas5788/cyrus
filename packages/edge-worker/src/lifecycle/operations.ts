import { createHash } from "node:crypto";
import { mkdir, open, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

export const StandRequest = z
	.object({
		operationId: z.string().uuid(),
		action: z.enum(["stop", "delete"]),
		slug: z
			.string()
			.min(1)
			.max(160)
			.regex(/^[A-Za-z0-9][A-Za-z0-9._+-]*$/),
		revision: z.string().regex(/^[a-f0-9]{64}$/),
		confirm: z.string().min(1).max(160),
	})
	.strict()
	.refine(
		(request) => request.confirm === request.slug,
		"Confirmation must name the stand",
	);

export type StandRequest = z.infer<typeof StandRequest>;
const Operation = z.object({
	request: StandRequest,
	fingerprint: z.string(),
	status: z.enum(["dispatching", "completed", "unknown"]),
	updatedAt: z.string(),
});
export type StandOperation = z.infer<typeof Operation>;
const MAX_JOURNAL_BYTES = 16 * 1024 * 1024;

/** One exclusive writer; a truncated or corrupt journal prevents mutation. */
export class OperationJournal {
	private writeFailed = false;

	private constructor(
		private directory: string,
		private operations: Map<string, StandOperation>,
	) {}

	static async load(directory: string): Promise<OperationJournal> {
		await mkdir(directory, { recursive: true, mode: 0o700 });
		const operations = new Map<string, StandOperation>();
		let journal = "";
		try {
			const path = join(directory, "operations.jsonl");
			if ((await stat(path)).size > MAX_JOURNAL_BYTES) {
				throw new Error(
					"Lifecycle journal requires maintenance before loading",
				);
			}
			journal = await readFile(path, "utf8");
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
				throw error;
			}
		}
		if (journal && !journal.endsWith("\n")) {
			throw new Error("Lifecycle journal is truncated");
		}
		for (const line of journal.split("\n").filter(Boolean)) {
			const operation = Operation.parse(JSON.parse(line));
			const previous = operations.get(operation.request.operationId);
			if (
				operation.fingerprint !== requestFingerprint(operation.request) ||
				(previous && previous.fingerprint !== operation.fingerprint) ||
				(previous?.status === "completed" && operation.status !== "completed")
			) {
				throw new Error(
					"Lifecycle journal contains conflicting operation history",
				);
			}
			operations.set(operation.request.operationId, operation);
		}
		return new OperationJournal(directory, operations);
	}

	get(operationId: string): StandOperation | undefined {
		const operation = this.operations.get(operationId);
		return operation?.status === "dispatching"
			? { ...operation, status: "unknown" }
			: operation;
	}

	unsettled(slug: string): boolean {
		return (
			this.writeFailed ||
			[...this.operations.values()].some(
				(operation) =>
					operation.request.slug === slug && operation.status !== "completed",
			)
		);
	}

	async append(operation: StandOperation): Promise<void> {
		if (this.writeFailed) {
			throw new Error(
				"Lifecycle journal requires recovery after a failed write",
			);
		}
		this.writeFailed = true;
		this.operations.set(operation.request.operationId, {
			...operation,
			status: "dispatching",
		});
		const file = await open(
			join(this.directory, "operations.jsonl"),
			"a",
			0o600,
		);
		try {
			await file.writeFile(`${JSON.stringify(operation)}\n`);
			await file.sync();
		} finally {
			await file.close();
		}
		const directory = await open(this.directory, "r");
		try {
			await directory.sync();
		} finally {
			await directory.close();
		}
		this.operations.set(operation.request.operationId, operation);
		this.writeFailed = false;
	}
}

export function requestFingerprint(request: StandRequest): string {
	return createHash("sha256")
		.update(
			JSON.stringify([
				request.action,
				request.slug,
				request.revision,
				request.confirm,
			]),
		)
		.digest("hex");
}
