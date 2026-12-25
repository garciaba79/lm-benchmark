import type {
	EvaluationIndex,
	EvaluationList,
	EvaluationReport,
} from "shared/types";

export class EvaluationRequestError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export const loadEvaluationIndex = async (): Promise<EvaluationIndex> => {
	const response = await fetch("/api/evaluations");
	const body = await readBody(response);
	if (!response.ok || !isIndex(body)) {
		throw new EvaluationRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const loadEvaluationList = async (): Promise<EvaluationList> => {
	const response = await fetch("/api/evaluations/list");
	const body = await readBody(response);
	if (!response.ok || !isList(body)) {
		throw new EvaluationRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const loadEvaluationReport = async (
	scenarioId: string,
	provider: string,
	model: string,
): Promise<EvaluationReport | null> => {
	const path = `/api/evaluations/${encodeURIComponent(scenarioId)}/${encodeURIComponent(provider)}/${encodeURIComponent(model)}`;
	const response = await fetch(path);
	const body = await readBody(response);
	if (response.status === 404) {
		return null;
	}
	if (!response.ok || !isReport(body)) {
		throw new EvaluationRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const deleteStoredEvaluation = async (request: {
	scenarioId: string;
	provider: string;
	model: string;
}): Promise<void> => {
	const response = await fetch("/api/evaluations/delete", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(request),
	});
	const body = await readBody(response);
	if (!response.ok) {
		throw new EvaluationRequestError(errorMessage(body), response.status);
	}
};

export const deleteScenarioEvaluations = async (
	scenarioId: string,
): Promise<void> => {
	const response = await fetch("/api/evaluations/delete-scenario", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ scenarioId }),
	});
	const body = await readBody(response);
	if (!response.ok) {
		throw new EvaluationRequestError(errorMessage(body), response.status);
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

const isIndex = (body: unknown): body is EvaluationIndex => {
	if (!body || typeof body !== "object") {
		return false;
	}
	return Array.isArray((body as { scenarios?: unknown }).scenarios);
};

const isList = (body: unknown): body is EvaluationList => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as { pairs?: unknown; rows?: unknown };
	return Array.isArray(record.pairs) && Array.isArray(record.rows);
};

const isReport = (body: unknown): body is EvaluationReport => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as { id?: unknown; rows?: unknown; messages?: unknown };
	return (
		typeof record.id === "string" &&
		Array.isArray(record.rows) &&
		Array.isArray(record.messages)
	);
};
