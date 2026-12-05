import { z } from "zod";
import type { StandRequest } from "./operations.js";

const MAX_RESPONSE_BYTES = 64 * 1024;
const REQUEST_TIMEOUT_MS = 10_000;
const Receipt = z.object({
	request: z.object({
		operationId: z.string(),
		action: z.enum(["stop", "delete"]),
		slug: z.string(),
		revision: z.string(),
		confirm: z.string(),
	}),
	status: z.enum(["dispatching", "completed", "unknown"]),
	fingerprint: z.string(),
	updatedAt: z.string(),
});

/** A transport failure never authorizes another POST; read the same operation ID. */
export class LifecycleClient {
	private endpoint: URL;
	constructor(private options: { url: string; token: string }) {
		this.endpoint = new URL(options.url);
		if (
			this.endpoint.username ||
			this.endpoint.password ||
			this.endpoint.search ||
			this.endpoint.hash ||
			!["http:", "https:"].includes(this.endpoint.protocol)
		) {
			throw new Error("Invalid lifecycle endpoint");
		}
	}

	async submit(request: StandRequest) {
		const response = await this.call("operations", {
			method: "POST",
			body: JSON.stringify(request),
		});
		const receipt = Receipt.parse(response);
		if (
			receipt.request.operationId !== request.operationId ||
			receipt.request.slug !== request.slug ||
			receipt.request.action !== request.action ||
			receipt.request.revision !== request.revision ||
			receipt.request.confirm !== request.confirm
		) {
			throw new Error("Lifecycle receipt does not match the request");
		}
		return receipt;
	}

	async status(operationId: string) {
		const receipt = Receipt.parse(
			await this.call(`operations/${encodeURIComponent(operationId)}`, {
				method: "GET",
			}),
		);
		if (receipt.request.operationId !== operationId) {
			throw new Error("Lifecycle receipt belongs to a different operation");
		}
		return receipt;
	}

	private async call(path: string, init: RequestInit): Promise<unknown> {
		const base = this.endpoint.href.endsWith("/")
			? this.endpoint
			: new URL(`${this.endpoint.href}/`);
		const response = await fetch(new URL(path, base), {
			...init,
			headers: {
				authorization: `Bearer ${this.options.token}`,
				"content-type": "application/json",
			},
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			redirect: "error",
		});
		if (!response.ok) {
			await response.body?.cancel();
			throw new Error(
				`Lifecycle operation was not confirmed (HTTP ${response.status}); inspect its operation ID before retrying`,
			);
		}
		const reader = response.body?.getReader();
		if (!reader) {
			throw new Error("Lifecycle response is empty");
		}
		const chunks: Uint8Array[] = [];
		let size = 0;
		try {
			while (true) {
				const { value, done } = await reader.read();
				if (done) {
					break;
				}
				size += value.byteLength;
				if (size > MAX_RESPONSE_BYTES) {
					throw new Error("Lifecycle response exceeds limit");
				}
				chunks.push(value);
			}
		} finally {
			await reader.cancel();
		}
		return JSON.parse(Buffer.concat(chunks).toString("utf8"));
	}
}
