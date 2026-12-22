import type { EvaluateCatalog } from "shared/types";

export class EvaluateRequestError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export interface EvaluateRunRequest {
	dryRun: boolean;
	force: boolean;
	provider: string;
	model: string;
	scenarios?: string[];
	models?: string[];
}

export const loadEvaluateCatalog = async (
	provider: string,
	model: string,
): Promise<EvaluateCatalog> => {
	const params = new URLSearchParams({ provider, model });
	const response = await fetch(`/api/evaluate/catalog?${params.toString()}`);
	const body = await readBody(response);
	if (!response.ok || !isCatalog(body)) {
		throw new EvaluateRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const startEvaluateJob = async (
	request: EvaluateRunRequest,
): Promise<{ id: string; alreadyRunning: boolean }> => {
	const payload: Record<string, unknown> = {
		type: "evaluate",
		dryRun: request.dryRun,
		force: request.force,
		provider: request.provider,
		model: request.model,
	};
	if (request.scenarios && request.scenarios.length > 0) {
		payload.scenarios = request.scenarios;
	}
	if (request.models && request.models.length > 0) {
		payload.models = request.models;
	}
	const response = await fetch("/api/jobs", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});
	const body = await readBody(response);
	if (!response.ok || !isStartedJob(body)) {
		throw new EvaluateRequestError(errorMessage(body), response.status);
	}
	return { id: body.id, alreadyRunning: body.alreadyRunning === true };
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

const isCatalog = (body: unknown): body is EvaluateCatalog => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as { scenarios?: unknown; models?: unknown };
	return Array.isArray(record.scenarios) && Array.isArray(record.models);
};

const isStartedJob = (
	body: unknown,
): body is { id: string; alreadyRunning?: boolean } => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const id = (body as { id?: unknown }).id;
	return typeof id === "string" && id.length > 0;
};
