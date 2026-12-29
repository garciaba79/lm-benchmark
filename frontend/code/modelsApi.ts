import type { ModelFilter, ModelListPayload, ModelView } from "shared/types";
import { readMessengerSnapshot } from "./messengerStore.ts";

export class ModelsRequestError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export interface CurrentJob {
	id: string;
	type: string | null;
}

export const loadModelList = async (
	filter: ModelFilter,
): Promise<ModelListPayload> => {
	const response = await fetch(`/api/models?filter=${filter}`);
	const body = await readBody(response);
	if (!response.ok || !isModelList(body)) {
		throw new ModelsRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const removeInactiveModels = async (): Promise<{ removed: number }> => {
	const response = await fetch("/api/models/remove-inactive", {
		method: "POST",
	});
	const body = await readBody(response);
	if (!response.ok || !isRemovedCount(body)) {
		const message = errorMessage(body);
		throw new ModelsRequestError(
			message || "The inactive models could not be removed.",
			response.status,
		);
	}
	return body;
};

export const loadModel = async (id: string): Promise<ModelView | null> => {
	const response = await fetch(`/api/models/${encodeURIComponent(id)}`);
	const body = await readBody(response);
	if (response.status === 404) {
		return null;
	}
	if (!response.ok || !isModelPayload(body)) {
		throw new ModelsRequestError(errorMessage(body), response.status);
	}
	return body.model;
};

export const loadCurrentJob = async (): Promise<CurrentJob | null> => {
	const response = await fetch("/api/jobs/current");
	const body = await readBody(response);
	if (!response.ok || !isJobPayload(body)) {
		throw new ModelsRequestError(errorMessage(body), response.status);
	}
	return body.job;
};

export const startModelsJob = async (
	dryRun: boolean,
): Promise<{ id: string }> => {
	const response = await fetch("/api/jobs", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ type: "models", dryRun }),
	});
	const body = await readBody(response);
	if (!response.ok || !isStartedJob(body)) {
		throw new ModelsRequestError(errorMessage(body), response.status);
	}
	return { id: body.id };
};

export const waitUntilJobEnds = async (
	id: string,
	isActive: () => boolean,
): Promise<void> => {
	while (isActive()) {
		await delay(readMessengerSnapshot().jobWaitMs);
		if (!isActive()) {
			return;
		}
		const current = await loadCurrentJob();
		if (!current || current.id !== id) {
			return;
		}
	}
};

const delay = (ms: number): Promise<void> => {
	return new Promise((resolve) => {
		window.setTimeout(resolve, ms);
	});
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

const isModelList = (body: unknown): body is ModelListPayload => {
	if (!body || typeof body !== "object") {
		return false;
	}
	return Array.isArray((body as { models?: unknown }).models);
};

const isModelPayload = (body: unknown): body is { model: ModelView } => {
	if (!body || typeof body !== "object" || !("model" in body)) {
		return false;
	}
	const model = (body as { model?: unknown }).model;
	if (!model || typeof model !== "object") {
		return false;
	}
	return typeof (model as { id?: unknown }).id === "string";
};

const isJobPayload = (body: unknown): body is { job: CurrentJob | null } => {
	if (!body || typeof body !== "object" || !("job" in body)) {
		return false;
	}
	const job = (body as { job?: unknown }).job;
	if (job === null) {
		return true;
	}
	if (!job || typeof job !== "object") {
		return false;
	}
	return typeof (job as { id?: unknown }).id === "string";
};

const isRemovedCount = (body: unknown): body is { removed: number } => {
	if (!body || typeof body !== "object") {
		return false;
	}
	return typeof (body as { removed?: unknown }).removed === "number";
};

const isStartedJob = (body: unknown): body is { id: string } => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const id = (body as { id?: unknown }).id;
	return typeof id === "string" && id.length > 0;
};
