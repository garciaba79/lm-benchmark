import type { ResultIndex, ResultView } from "shared/types";

export class ResultRequestError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export const loadResultIndex = async (): Promise<ResultIndex> => {
	const response = await fetch("/api/results");
	const body = await readBody(response);
	if (!response.ok || !isIndex(body)) {
		throw new ResultRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const loadResultView = async (
	scenarioId: string,
	modelId: string,
): Promise<ResultView | null> => {
	const path = `/api/results?scenarioId=${encodeURIComponent(scenarioId)}&modelId=${encodeURIComponent(modelId)}`;
	const response = await fetch(path);
	const body = await readBody(response);
	if (response.status === 404) {
		return null;
	}
	if (!response.ok || !isView(body)) {
		throw new ResultRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const deleteStoredResult = async (request: {
	scenario: string;
	key: string;
}): Promise<void> => {
	const response = await fetch("/api/results/delete", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(request),
	});
	const body = await readBody(response);
	if (!response.ok) {
		throw new ResultRequestError(errorMessage(body), response.status);
	}
};

export const deleteScenarioResults = async (
	scenario: string,
): Promise<void> => {
	const response = await fetch("/api/results/delete-scenario", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ scenario }),
	});
	const body = await readBody(response);
	if (!response.ok) {
		throw new ResultRequestError(errorMessage(body), response.status);
	}
};

const readBody = async (response: Response): Promise<unknown> => {
	return response.json().catch(() => null);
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

const isIndex = (body: unknown): body is ResultIndex => {
	if (!body || typeof body !== "object") {
		return false;
	}
	return Array.isArray((body as { scenarios?: unknown }).scenarios);
};

const isView = (body: unknown): body is ResultView => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as {
		id?: unknown;
		modelId?: unknown;
		scenario?: unknown;
		key?: unknown;
		messages?: unknown;
	};
	return (
		typeof record.id === "string" &&
		typeof record.modelId === "string" &&
		typeof record.scenario === "string" &&
		typeof record.key === "string" &&
		Array.isArray(record.messages)
	);
};
