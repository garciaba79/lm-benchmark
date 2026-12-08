import { errorText } from "../../utils.js";

export async function postJson(
	url: string,
	headers: Record<string, string>,
	payload: unknown,
	timeoutSeconds: number,
	label: string,
	includeBody: boolean,
): Promise<unknown> {
	let response: Response;
	try {
		response = await fetch(url, {
			method: "POST",
			headers,
			body: JSON.stringify(payload),
			signal: AbortSignal.timeout(timeoutSeconds * 1000),
		});
	} catch (error) {
		throw new Error(
			`${label} API request failed: ${networkError(error, timeoutSeconds)}`,
		);
	}
	const text = await response.text();
	if (!response.ok) {
		const detail = includeBody && text ? `\n${text.slice(0, 1000)}` : "";
		throw new Error(
			`${label} API request failed: HTTP ${response.status} ${response.statusText} for url: ${url}${detail}`,
		);
	}
	try {
		return JSON.parse(text) as unknown;
	} catch (error) {
		throw new Error(`${label} API request failed: ${errorText(error)}`);
	}
}

export function tokenCount(value: unknown): number {
	if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
		return 0;
	}
	return Math.trunc(value);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function networkError(error: unknown, timeoutSeconds: number): string {
	if (isTimeout(error)) {
		return `timed out after ${timeoutSeconds} seconds`;
	}
	if (error instanceof Error && error.cause instanceof Error) {
		return error.cause.message;
	}
	return errorText(error);
}

function isTimeout(error: unknown): boolean {
	if (error instanceof Error && error.name === "TimeoutError") {
		return true;
	}
	return error instanceof Error && error.cause instanceof Error
		? error.cause.name === "TimeoutError"
		: false;
}
