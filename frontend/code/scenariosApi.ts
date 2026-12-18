import type {
	PurgeScope,
	ScenarioCategory,
	ScenarioDetail,
	ScenarioDraft,
	ScenarioListFilter,
	ScenarioListPayload,
} from "shared/types";

export class ScenariosRequestError extends Error {
	readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.status = status;
	}
}

export const loadScenarioList = async (
	filter: ScenarioListFilter,
): Promise<ScenarioListPayload> => {
	const response = await fetch(`/api/scenarios?filter=${filter}`);
	const body = await readBody(response);
	if (!response.ok || !isScenarioList(body)) {
		throw new ScenariosRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const loadScenario = async (
	id: string,
): Promise<ScenarioDetail | null> => {
	const response = await fetch(scenarioPath(id));
	const body = await readBody(response);
	if (response.status === 404) {
		return null;
	}
	if (!response.ok || !isScenarioDetail(body)) {
		throw new ScenariosRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const loadCategories = async (
	exceptId?: string,
): Promise<ScenarioCategory[]> => {
	const query = exceptId ? `?except=${encodeURIComponent(exceptId)}` : "";
	const response = await fetch(`/api/scenarios/categories${query}`);
	const body = await readBody(response);
	if (!response.ok || !isCategoryList(body)) {
		throw new ScenariosRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const createScenario = async (
	draft: ScenarioDraft,
): Promise<ScenarioDetail> => {
	const response = await fetch("/api/scenarios", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(draft),
	});
	const body = await readBody(response);
	if (!response.ok || !isScenarioDetail(body)) {
		throw new ScenariosRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const saveScenario = async (
	id: string,
	draft: ScenarioDraft,
): Promise<ScenarioDetail> => {
	const response = await fetch(scenarioPath(id), {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(draft),
	});
	const body = await readBody(response);
	if (!response.ok || !isScenarioDetail(body)) {
		throw new ScenariosRequestError(errorMessage(body), response.status);
	}
	return body;
};

export const markScenarioDeleted = async (id: string): Promise<void> => {
	await postScenario("/api/scenarios/delete", { id });
};

export const restoreScenario = async (id: string): Promise<void> => {
	await postScenario("/api/scenarios/restore", { id });
};

export const purgeDeleted = async (
	scope: PurgeScope,
): Promise<{ removed: number }> => {
	const response = await fetch("/api/scenarios/purge", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ scope }),
	});
	const body = await readBody(response);
	if (!response.ok || !isPurgeResult(body)) {
		throw new ScenariosRequestError(errorMessage(body), response.status);
	}
	return body;
};

const scenarioPath = (id: string): string => {
	return `/api/scenarios/${encodeURIComponent(id)}`;
};

const postScenario = async (
	path: string,
	body: { id: string },
): Promise<void> => {
	const response = await fetch(path, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	const payload = await readBody(response);
	if (!response.ok) {
		throw new ScenariosRequestError(errorMessage(payload), response.status);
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

const isScenarioList = (body: unknown): body is ScenarioListPayload => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as { scenarios?: unknown; retentionDays?: unknown };
	return (
		Array.isArray(record.scenarios) && typeof record.retentionDays === "number"
	);
};

const isScenarioDetail = (body: unknown): body is ScenarioDetail => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as {
		id?: unknown;
		scenario?: unknown;
		name?: unknown;
		category?: unknown;
		questions?: unknown;
		active?: unknown;
	};
	return (
		typeof record.id === "string" &&
		typeof record.scenario === "string" &&
		typeof record.name === "string" &&
		typeof record.category === "string" &&
		Array.isArray(record.questions) &&
		typeof record.active === "boolean"
	);
};

const isCategoryList = (body: unknown): body is ScenarioCategory[] => {
	return Array.isArray(body);
};

const isPurgeResult = (body: unknown): body is { removed: number } => {
	if (!body || typeof body !== "object") {
		return false;
	}
	return typeof (body as { removed?: unknown }).removed === "number";
};
