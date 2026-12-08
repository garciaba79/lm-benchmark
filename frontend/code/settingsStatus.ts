import type {
	ColorMode,
	EvaluationProviderId,
	SettingsModelChoice,
	SettingsModelList,
	SettingsPresence,
	SettingsStatus,
} from "shared/types";

const providerIds: readonly EvaluationProviderId[] = [
	"grok_api",
	"openai",
	"gemini",
	"anthropic",
	"lm_studio",
];

export const loadSettingsStatus = async (): Promise<SettingsStatus> => {
	const response = await fetch("/api/settings");
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		throw new Error(errorMessage(body, "settings status request failed"));
	}
	if (!isSettingsStatus(body)) {
		throw new Error("settings status payload was not recognized");
	}
	return body;
};

export const saveSettings = async (body: unknown): Promise<SettingsStatus> => {
	const response = await fetch("/api/settings", {
		method: "PUT",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	const payload: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		throw new Error(errorMessage(payload, "settings update failed"));
	}
	if (!isSettingsStatus(payload)) {
		throw new Error("settings status payload was not recognized");
	}
	return payload;
};

export const loadSettingsModels = async (
	provider: EvaluationProviderId,
	role: "evaluation" | "summary",
): Promise<SettingsModelList> => {
	const params = new URLSearchParams({ provider, role });
	const response = await fetch(`/api/settings/models?${params.toString()}`);
	const body: unknown = await response.json().catch(() => null);
	if (!response.ok) {
		throw new Error(errorMessage(body, "model list request failed"));
	}
	if (!isModelList(body)) {
		throw new Error("model list payload was not recognized");
	}
	return body;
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

const isPresence = (value: unknown): value is SettingsPresence => {
	return value === "configured" || value === "missing" || value === "invalid";
};

const isColorMode = (value: unknown): value is ColorMode => {
	return value === "light" || value === "dark" || value === "auto";
};

const isProviderId = (value: unknown): value is EvaluationProviderId => {
	return providerIds.includes(value as EvaluationProviderId);
};

const isFiniteNumber = (value: unknown): value is number => {
	return typeof value === "number" && Number.isFinite(value);
};

const isSettingsStatus = (value: unknown): value is SettingsStatus => {
	if (!isRecord(value)) {
		return false;
	}
	if (!isRecord(value.appearance) || !isColorMode(value.appearance.colorMode)) {
		return false;
	}
	if (value.language !== "en") {
		return false;
	}
	if (!isEvaluation(value.evaluation) || !isLmStudio(value.lmStudio)) {
		return false;
	}
	if (!isBenchmark(value.benchmark) || !isMongo(value.mongodb)) {
		return false;
	}
	return Array.isArray(value.providers) && value.providers.every(isProvider);
};

const isEvaluation = (
	value: unknown,
): value is SettingsStatus["evaluation"] => {
	if (!isRecord(value) || !isProviderId(value.providerId)) {
		return false;
	}
	return (
		typeof value.providerLabel === "string" &&
		typeof value.model === "string" &&
		typeof value.endpoint === "string" &&
		isFiniteNumber(value.batchSize) &&
		isFiniteNumber(value.timeoutSeconds) &&
		isFiniteNumber(value.maxTokens)
	);
};

const isProvider = (
	value: unknown,
): value is SettingsStatus["providers"][number] => {
	if (!isRecord(value) || !isProviderId(value.id)) {
		return false;
	}
	if (value.presence !== "configured" && value.presence !== "missing") {
		return false;
	}
	return (
		typeof value.label === "string" &&
		typeof value.endpoint === "string" &&
		typeof value.model === "string" &&
		typeof value.active === "boolean"
	);
};

const isLmStudio = (value: unknown): value is SettingsStatus["lmStudio"] => {
	if (!isRecord(value) || !isPresence(value.presence)) {
		return false;
	}
	if (
		value.tokenPresence !== "configured" &&
		value.tokenPresence !== "missing"
	) {
		return false;
	}
	return (
		typeof value.url === "string" &&
		typeof value.evaluationModel === "string" &&
		typeof value.summaryModel === "string"
	);
};

const isBenchmark = (value: unknown): value is SettingsStatus["benchmark"] => {
	if (!isRecord(value)) {
		return false;
	}
	return (
		isFiniteNumber(value.chatTimeoutSeconds) &&
		isFiniteNumber(value.defaultContextLength) &&
		isFiniteNumber(value.installedRamGb) &&
		isFiniteNumber(value.installedVramGb) &&
		isFiniteNumber(value.ramSpillThresholdPercent)
	);
};

const isMongo = (value: unknown): value is SettingsStatus["mongodb"] => {
	if (!isRecord(value)) {
		return false;
	}
	if (value.presence !== "configured" && value.presence !== "missing") {
		return false;
	}
	return typeof value.host === "string" && typeof value.database === "string";
};

const isModelChoice = (value: unknown): value is SettingsModelChoice => {
	if (!isRecord(value)) {
		return false;
	}
	return typeof value.id === "string" && typeof value.suggested === "boolean";
};

const isModelList = (value: unknown): value is SettingsModelList => {
	if (!isRecord(value) || !isProviderId(value.provider)) {
		return false;
	}
	if (value.role !== "evaluation" && value.role !== "summary") {
		return false;
	}
	return (
		typeof value.selected === "string" &&
		typeof value.suggested === "string" &&
		Array.isArray(value.models) &&
		value.models.every(isModelChoice)
	);
};
