import { once } from "node:events";
import { createServer } from "node:http";
import { expect, test } from "vitest";
import { LifecycleClient } from "./client.js";
import { requestFingerprint, type StandRequest } from "./operations.js";

const request: StandRequest = {
	operationId: "71cf970b-614f-4569-ac5b-2659765baefc",
	action: "stop",
	slug: "feature",
	revision: "a".repeat(64),
	confirm: "feature",
};

test("client reads the same operation after a lost response without repeating dispatch", async () => {
	let posts = 0;
	const receipt = {
		request,
		fingerprint: requestFingerprint(request),
		status: "unknown",
		updatedAt: new Date().toISOString(),
	};
	const server = createServer((incoming, response) => {
		if (incoming.headers.authorization !== "Bearer fixture-token") {
			response.writeHead(401).end();
			return;
		}
		if (incoming.method === "POST") {
			posts++;
			incoming.socket.destroy();
			return;
		}
		response.setHeader("content-type", "application/json");
		response.end(JSON.stringify(receipt));
	});
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	const address = server.address();
	if (!address || typeof address === "string") {
		throw new Error("Missing fixture address");
	}
	const client = new LifecycleClient({
		url: `http://127.0.0.1:${address.port}/api/lifecycle`,
		token: "fixture-token",
	});
	try {
		await expect(client.submit(request)).rejects.toThrow();
		expect(await client.status(request.operationId)).toEqual(receipt);
		expect(posts).toBe(1);
	} finally {
		server.closeAllConnections();
		await new Promise<void>((resolve, reject) =>
			server.close((error) => (error ? reject(error) : resolve())),
		);
	}
});
