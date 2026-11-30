import { apiToken } from "../envValues.js";
import { errorText } from "../utils.js";
import { modelsFromPayload } from "./catalog.js";
import type { RawModel } from "./types.js";

const requestTimeoutMs = 30_000;

export async function fetchLmModels(url: string): Promise<RawModel[]> {
	const headers: Record<string, string> = {
		"Content-Type": "application/json",
	};
	const token = apiToken();
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}
	let response: Response;
	try {
		response = await fetch(url, {
			headers,
			signal: AbortSignal.timeout(requestTimeoutMs),
		});
	} catch (error) {
		throw new Error(fetchError(error));
	}
	if (!response.ok) {
		throw new Error(
			`HTTP ${response.status} ${response.statusText} for url: ${url}`,
		);
	}
	let payload: unknown;
	try {
		payload = await response.json();
	} catch {
		throw new Error("response was not valid JSON");
	}
	return modelsFromPayload(payload);
}

function fetchError(error: unknown): string {
	if (error instanceof Error && error.name === "TimeoutError") {
		return "timed out after 30 seconds";
	}
	if (error instanceof Error && error.cause instanceof Error) {
		return error.cause.message;
	}
	return errorText(error);
}
