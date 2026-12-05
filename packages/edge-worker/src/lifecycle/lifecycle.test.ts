import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Fastify from "fastify";
import { afterEach, expect, test } from "vitest";
import {
	OperationJournal,
	requestFingerprint,
	type StandRequest,
} from "./operations.js";
import { mountLifecycleRoutes } from "./routes.js";
import { StandLifecycle } from "./service.js";

const temporaryDirectories: string[] = [];
const token = "test-credential-with-at-least-32-bytes";
const request: StandRequest = {
	operationId: "71cf970b-614f-4569-ac5b-2659765baefc",
	action: "stop",
	slug: "feature",
	revision: "a".repeat(64),
	confirm: "feature",
};

afterEach(async () => {
	for (const directory of temporaryDirectories.splice(0)) {
		await rm(directory, { recursive: true, force: true });
	}
});

async function fixture(script: string) {
	const directory = await mkdtemp(join(tmpdir(), "cyrus-lifecycle-"));
	temporaryDirectories.push(directory);
	await mkdir(join(directory, "scripts"));
	await writeFile(join(directory, "scripts/wt.py"), script);
	const journal = await OperationJournal.load(join(directory, "journal"));
	const service = new StandLifecycle({ journal, consoleRoot: directory });
	return { directory, journal, service };
}

test("accepted operation survives reload and duplicate requests do not execute twice", async () => {
	const { directory, journal, service } = await fixture(
		'from pathlib import Path\np = Path("calls")\np.write_text(p.read_text() + "x" if p.exists() else "x")\n',
	);
	const completed = await service.execute(request);
	expect(completed.status).toBe("completed");
	await service.execute(request);
	const restored = await OperationJournal.load(join(directory, "journal"));
	expect(restored.get(request.operationId)).toEqual(
		journal.get(request.operationId),
	);
	expect(await readFile(join(directory, "calls"), "utf8")).toBe("x");
	await expect(
		service.execute({ ...request, action: "delete" }),
	).rejects.toThrow("conflicts");
});

test("partial adapter failure blocks both duplicate execution and new operations for the stand", async () => {
	const { directory, service } = await fixture(
		'from pathlib import Path\nPath("partial").write_text("stopped")\nraise SystemExit(1)\n',
	);
	await expect(service.execute(request)).rejects.toThrow();
	const restored = await OperationJournal.load(join(directory, "journal"));
	const recovered = new StandLifecycle({
		journal: restored,
		consoleRoot: directory,
	});
	expect((await recovered.execute(request)).status).toBe("unknown");
	await expect(
		recovered.execute({
			...request,
			operationId: "75cf970b-614f-4569-ac5b-2659765baefc",
		}),
	).rejects.toThrow("reconciliation");
});

test("a crash after durable dispatch never replays the command", async () => {
	const { directory, journal } = await fixture(
		'raise RuntimeError("must not run")\n',
	);
	await journal.append({
		request,
		fingerprint: requestFingerprint(request),
		status: "dispatching",
		updatedAt: new Date().toISOString(),
	});
	const restored = await OperationJournal.load(join(directory, "journal"));
	const recovered = new StandLifecycle({
		journal: restored,
		consoleRoot: directory,
	});
	expect((await recovered.execute(request)).status).toBe("unknown");
});

test("truncated journal fails closed instead of losing delivery history", async () => {
	const { directory } = await fixture("");
	await writeFile(
		join(directory, "journal", "operations.jsonl"),
		'{"request":',
	);
	await expect(
		OperationJournal.load(join(directory, "journal")),
	).rejects.toThrow("truncated");
});

test("a failed journal write blocks commands for every stand until recovery", async () => {
	const { directory, journal, service } = await fixture(
		'raise RuntimeError("must not run")\n',
	);
	await mkdir(join(directory, "journal", "operations.jsonl"));
	await expect(service.execute(request)).rejects.toThrow();
	await expect(
		service.execute({
			...request,
			slug: "other",
			confirm: "other",
			operationId: "75cf970b-614f-4569-ac5b-2659765baefc",
		}),
	).rejects.toThrow("reconciliation");
	expect(journal.get(request.operationId)?.status).toBe("unknown");
});

test("recovery rejects a changed payload under the same operation identity", async () => {
	const { directory, journal } = await fixture("");
	const operation = {
		request,
		fingerprint: requestFingerprint(request),
		status: "dispatching" as const,
		updatedAt: new Date().toISOString(),
	};
	await journal.append(operation);
	const conflicting = {
		...operation,
		request: { ...request, action: "delete" as const },
	};
	await writeFile(
		join(directory, "journal", "operations.jsonl"),
		`${JSON.stringify(operation)}\n${JSON.stringify(conflicting)}\n`,
	);
	await expect(
		OperationJournal.load(join(directory, "journal")),
	).rejects.toThrow("conflicting");
});

test("HTTP boundary requires authority and exact confirmation before reaching the adapter", async () => {
	const { journal, service } = await fixture("");
	const app = Fastify();
	mountLifecycleRoutes(app, {
		journal,
		service,
		token,
		registryPath: "/unused-test-registry",
	});
	try {
		const unauthorized = await app.inject({
			method: "POST",
			url: "/api/lifecycle/operations",
			payload: request,
		});
		expect(unauthorized.statusCode).toBe(401);
		const headers = { authorization: `Bearer ${token}` };
		const rejected = await app.inject({
			method: "POST",
			url: "/api/lifecycle/operations",
			headers,
			payload: { ...request, confirm: "other" },
		});
		expect(rejected.statusCode).toBe(400);
		const accepted = await app.inject({
			method: "POST",
			url: "/api/lifecycle/operations",
			headers,
			payload: request,
		});
		expect(accepted.json().status).toBe("completed");
		const status = await app.inject({
			url: `/api/lifecycle/operations/${request.operationId}`,
			headers,
		});
		expect(status.json()).toEqual(accepted.json());
	} finally {
		await app.close();
	}
});
