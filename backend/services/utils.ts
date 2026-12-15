export function stripTrailingSlashes(value: string): string {
	return value.replace(/\/+$/, "");
}

export function isHttpUrl(value: string): boolean {
	try {
		const url = new URL(value);
		return url.protocol === "http:" || url.protocol === "https:";
	} catch {
		return false;
	}
}

export function errorText(error: unknown): string {
	if (error instanceof Error) {
		return error.message;
	}
	return String(error);
}

/** A non-empty reason. An empty cause message is not used. */
export function reasonText(error: unknown): string {
	if (error instanceof Error && error.name === "TimeoutError") {
		return "timed out";
	}
	if (error instanceof Error && error.cause instanceof Error) {
		const cause = error.cause.message.trim();
		if (cause) {
			return cause;
		}
	}
	const message = errorText(error).trim();
	return message || "the request failed";
}
