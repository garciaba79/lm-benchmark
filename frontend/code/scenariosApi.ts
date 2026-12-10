import type {
	PurgeScope,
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

export const markScenarioDeleted = async (scenario: string): Promise<void> => {
	await postScenario("/api/scenarios/delete", { scenario });
};

export const restoreScenario = async (scenario: string): Promise<void> => {
	await postScenario("/api/scenarios/restore", { scenario });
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

const postScenario = async (
	path: string,
	body: { scenario: string },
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

const isPurgeResult = (body: unknown): body is { removed: number } => {
	if (!body || typeof body !== "object") {
		return false;
	}
	return typeof (body as { removed?: unknown }).removed === "number";
};
