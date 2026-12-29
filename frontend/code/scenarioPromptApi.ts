import type { ScenarioPromptPayload } from "shared/types";

export const loadScenarioPrompt = async (): Promise<string> => {
	const response = await fetch("/api/scenario-prompt");
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok || !isPayload(body)) {
		throw new Error(errorMessage(body, "scenario prompt request failed"));
	}
	return body.prompt;
};

export const saveScenarioPrompt = async (prompt: string): Promise<string> => {
	const response = await fetch("/api/scenario-prompt", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ prompt }),
	});
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok || !isPayload(body)) {
		throw new Error(errorMessage(body, "scenario prompt update failed"));
	}
	return body.prompt;
};

const isPayload = (value: unknown): value is ScenarioPromptPayload => {
	if (!isRecord(value)) {
		return false;
	}
	return typeof value.prompt === "string";
};

const errorMessage = (body: unknown, fallback: string): string => {
	if (isRecord(body) && typeof body.error === "string" && body.error) {
		return body.error;
	}
	return fallback;
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
	return typeof value === "object" && value !== null;
};
