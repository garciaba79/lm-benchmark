import type { ResultIndexEvaluation, ResultIndexScenario } from "shared/types";

export const optionLabel = (name: string, key: string): string => {
	return `${name} (${key})`;
};

export const formatFinishedDate = (value: string | null): string | null => {
	if (!value) {
		return null;
	}
	const parsed = Date.parse(value);
	if (!Number.isFinite(parsed)) {
		return value;
	}
	return new Date(parsed).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
};

export const formatTotalTime = (seconds: number | null): string | null => {
	if (seconds === null) {
		return null;
	}
	return `${seconds.toFixed(1)} s`;
};

export const formatSpeed = (tps: number | null): string | null => {
	if (tps === null) {
		return null;
	}
	return `${tps.toFixed(1)} t/s`;
};

export const formatContextUsed = (
	used: number | null,
	length: number | null,
): string | null => {
	if (used === null || length === null) {
		return null;
	}
	return `${used.toLocaleString("en-US")} / ${length.toLocaleString("en-US")}`;
};

export const formatInference = (
	inference: Record<string, unknown> | null,
): string | null => {
	if (!inference) {
		return null;
	}
	const parts: string[] = [];
	for (const [key, value] of Object.entries(inference)) {
		if (value === null || value === undefined || value === "") {
			continue;
		}
		if (typeof value === "object") {
			continue;
		}
		parts.push(`${inferenceLabel(key)} ${String(value)}`);
	}
	if (parts.length === 0) {
		return null;
	}
	return parts.join(" · ");
};

export const formatTurnStats = (line: string | null): string | null => {
	if (!line) {
		return null;
	}
	const tps = matchText(line, /([\d.]+)\s*t\/s/i);
	const tokens = matchText(line, /([\d,]+)\s*tokens/i);
	const seconds = matchText(line, /([\d.]+)\s*s(?:ec(?:onds)?)?(?!\/)\b/i);
	const parts: string[] = [];
	if (tps) {
		parts.push(`${tps} t/s`);
	}
	if (tokens) {
		const count = Number(tokens.replaceAll(",", "")).toLocaleString("en-US");
		parts.push(`${count} tokens`);
	}
	if (seconds) {
		parts.push(`${seconds} s`);
	}
	if (parts.length === 0) {
		return line;
	}
	return parts.join(" · ");
};

export const preferredEvaluation = (
	pairs: readonly ResultIndexEvaluation[],
	provider: string,
	model: string,
): ResultIndexEvaluation | null => {
	if (pairs.length === 0) {
		return null;
	}
	const match = pairs.find(
		(pair) => pair.provider === provider && pair.model === model,
	);
	return match ?? pairs[0] ?? null;
};

export const findScenario = (
	scenarios: readonly ResultIndexScenario[],
	scenarioId: string,
): ResultIndexScenario | null => {
	return scenarios.find((item) => item.id === scenarioId) ?? null;
};

export const findScenarioByKey = (
	scenarios: readonly ResultIndexScenario[],
	scenario: string,
): ResultIndexScenario | null => {
	return scenarios.find((item) => item.scenario === scenario) ?? null;
};

const inferenceLabel = (key: string): string => {
	if (key === "temperature") {
		return "temp";
	}
	return key.replaceAll("_", " ");
};

const matchText = (line: string, pattern: RegExp): string | null => {
	const match = pattern.exec(line);
	return match?.[1] ?? null;
};
