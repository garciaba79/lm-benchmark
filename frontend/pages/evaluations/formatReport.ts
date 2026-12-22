import type { EvaluationScoreView } from "shared/types";

export type ScoreField =
	| "avgTps"
	| "correctness"
	| "quality"
	| "taskUnderstanding"
	| "instructionFollowing"
	| "usefulness"
	| "faithfulness";

const fields: ScoreField[] = [
	"avgTps",
	"correctness",
	"quality",
	"taskUnderstanding",
	"instructionFollowing",
	"usefulness",
	"faithfulness",
];

export type ScorePeaks = Record<ScoreField, number | null>;

export const scorePeaks = (
	rows: readonly EvaluationScoreView[],
): ScorePeaks => {
	const peaks = {} as ScorePeaks;
	for (const field of fields) {
		let best: number | null = null;
		for (const row of rows) {
			const value = row[field];
			if (value === null) {
				continue;
			}
			if (best === null || value > best) {
				best = value;
			}
		}
		peaks[field] = best;
	}
	return peaks;
};

export const isPeak = (
	peaks: ScorePeaks,
	field: ScoreField,
	value: number | null,
): boolean => {
	if (value === null) {
		return false;
	}
	return peaks[field] === value;
};

export const filterScoreRows = (
	rows: readonly EvaluationScoreView[],
	query: string,
): EvaluationScoreView[] => {
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [...rows];
	}
	return rows.filter((row) => {
		const haystack = `${row.displayName} ${row.key}`.toLowerCase();
		return haystack.includes(needle);
	});
};

export const formatScore = (value: number | null): string => {
	if (value === null) {
		return "—";
	}
	return value.toLocaleString("en-US");
};

export const formatTotalTime = (seconds: number | null): string => {
	if (seconds === null) {
		return "—";
	}
	return `${seconds.toFixed(1)} s`;
};

export const formatEvaluatedDate = (value: string): string => {
	const parsed = Date.parse(value);
	if (!Number.isFinite(parsed)) {
		return value || "—";
	}
	return new Date(parsed).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
	});
};

export const toggleScoreKey = (
	selected: readonly string[],
	key: string,
	additive: boolean,
): string[] => {
	if (additive) {
		if (selected.includes(key)) {
			return selected.filter((item) => item !== key);
		}
		return [...selected, key];
	}
	if (selected.length === 1 && selected[0] === key) {
		return [];
	}
	return [key];
};
