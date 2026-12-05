import { execFile } from "node:child_process";
import { open, realpath } from "node:fs/promises";
import { join } from "node:path";
import {
	type OperationJournal,
	requestFingerprint,
	type StandOperation,
	type StandRequest,
} from "./operations.js";

const COMMAND_TIMEOUT_MS = 240_000;
const MAX_OUTPUT_BYTES = 64 * 1024;

export class StandLifecycle {
	private busy = false;

	constructor(
		private options: { journal: OperationJournal; consoleRoot: string },
	) {}

	async execute(request: StandRequest): Promise<StandOperation> {
		const fingerprint = requestFingerprint(request);
		const previous = this.options.journal.get(request.operationId);
		if (previous) {
			if (previous.fingerprint !== fingerprint) {
				throw new Error("Operation ID conflicts with an existing request");
			}
			return previous;
		}
		if (this.busy || this.options.journal.unsettled(request.slug)) {
			throw new Error("Stand operation is busy or requires reconciliation");
		}
		this.busy = true;
		try {
			return await this.dispatch(request, fingerprint);
		} finally {
			this.busy = false;
		}
	}

	private async dispatch(
		request: StandRequest,
		fingerprint: string,
	): Promise<StandOperation> {
		const operation: StandOperation = {
			request,
			fingerprint,
			status: "dispatching",
			updatedAt: new Date().toISOString(),
		};
		await this.options.journal.append(operation);
		try {
			await runConsoleAction(this.options.consoleRoot, request);
		} catch (error) {
			// A nonzero exit may follow partial teardown; it does not authorize a retry.
			await this.options.journal.append({
				...operation,
				status: "unknown",
				updatedAt: new Date().toISOString(),
			});
			throw error;
		}
		const completed: StandOperation = {
			...operation,
			status: "completed",
			updatedAt: new Date().toISOString(),
		};
		await this.options.journal.append(completed);
		return completed;
	}
}

async function runConsoleAction(
	consoleRoot: string,
	request: StandRequest,
): Promise<void> {
	const root = await realpath(consoleRoot);
	await new Promise<void>((resolve, reject) => {
		const child = execFile(
			"python3",
			[
				join(root, "scripts/wt.py"),
				"guarded-action",
				request.action,
				request.slug,
				request.revision,
			],
			{ cwd: root, timeout: COMMAND_TIMEOUT_MS, maxBuffer: MAX_OUTPUT_BYTES },
			(error) => {
				if (error) {
					reject(error);
				} else {
					resolve();
				}
			},
		);
		child.stdin?.end();
	});
}

/** Persistent lock fails closed after a crash; recovery must inspect uncertain operations. */
export async function acquireLifecycleWriter(
	directory: string,
): Promise<() => Promise<void>> {
	const lock = await open(join(directory, "writer.lock"), "wx", 0o600);
	await lock.writeFile(String(process.pid));
	await lock.sync();
	return async () => {
		await lock.close();
	};
}
