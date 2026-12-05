import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { projectStandInventory, standRevision } from "./inventory.js";

const entry = {
	path: "/projects/console/.agents/arbitrary-name",
	branch: "feature/x",
	slot: 3,
	db_name: "backend_x",
	backend: "docker" as const,
};

test("inventory uses registry slots rather than guessing from worktree names", () => {
	const snapshot = projectStandInventory({ feature: entry }, [
		{
			Id: "owned",
			State: "running",
			Labels: { "com.docker.compose.project": "console-3" },
		},
		{
			Id: "orphan",
			State: "running",
			Labels: { "com.docker.compose.project": "console-7" },
		},
		{
			Id: "shared",
			State: "running",
			Labels: { "com.docker.compose.project": "console-0" },
		},
	]);
	expect(
		snapshot.stands[0]?.containers.map((container) => container.Id),
	).toEqual(["owned"]);
	expect(snapshot.orphans.map((container) => container.Id)).toEqual(["orphan"]);
});

test("duplicate slots and exact paths remain visible as ownership conflicts", () => {
	const snapshot = projectStandInventory(
		{
			first: entry,
			second: { ...entry, path: "/other" },
			third: { ...entry, slot: 5 },
		},
		[],
	);
	expect(snapshot.stands[0]?.conflicts).toEqual(["second", "third"]);
});

test("revision preserves the Console fingerprint order and null lifecycle", () => {
	const expected = createHash("sha256")
		.update(
			JSON.stringify([
				entry.path,
				entry.branch,
				3,
				entry.db_name,
				null,
				"docker",
			]),
		)
		.digest("hex");
	expect(standRevision(entry)).toBe(expected);
	expect(standRevision({ ...entry, lifecycle: "removing" })).not.toBe(expected);
});
