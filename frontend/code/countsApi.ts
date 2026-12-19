export interface PageCounts {
	results: number;
	evaluations: number;
	scenarios: number;
	models: number;
}

export const loadPageCounts = async (): Promise<PageCounts> => {
	const response = await fetch("/api/counts");
	const body = await response.json().catch(() => null);
	if (!response.ok || !isPageCounts(body)) {
		const message = errorMessage(body) || "The counts are unavailable.";
		throw new Error(message);
	}
	return body;
};

const errorMessage = (body: unknown): string => {
	if (!body || typeof body !== "object" || !("error" in body)) {
		return "";
	}
	const error = (body as { error?: unknown }).error;
	if (typeof error === "string") {
		return error;
	}
	return "";
};

const isPageCounts = (body: unknown): body is PageCounts => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const counts = body as Partial<PageCounts>;
	return (
		typeof counts.results === "number" &&
		typeof counts.evaluations === "number" &&
		typeof counts.scenarios === "number" &&
		typeof counts.models === "number"
	);
};
