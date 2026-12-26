import type { EvaluationScoreView } from "shared/types";
import { toggleRow } from "../../code/rowSelection.ts";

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

export const scoreSortColumns = [
	"model",
	"avgTps",
	"correctness",
	"quality",
	"taskUnderstanding",
	"instructionFollowing",
	"usefulness",
	"faithfulness",
	"notes",
] as const;

export type ScoreSortColumn = (typeof scoreSortColumns)[number];

export type ScoreSortDirection = "asc" | "desc";

export const isScoreSortColumn = (value: string): value is ScoreSortColumn => {
	return scoreSortColumns.some((column) => column === value);
};

export const sortScoreRows = (
	rows: readonly EvaluationScoreView[],
	column: ScoreSortColumn | null,
	direction: ScoreSortDirection,
): EvaluationScoreView[] => {
	if (!column) {
		return [...rows];
	}
	const sorted = rows.map((row, index) => ({ row, index }));
	sorted.sort((left, right) => {
		const compared = compareScoreRows(left.row, right.row, column, direction);
		if (compared !== 0) {
			return compared;
		}
		const byName = left.row.displayName.localeCompare(right.row.displayName);
		if (byName !== 0) {
			return byName;
		}
		return left.index - right.index;
	});
	return sorted.map((item) => item.row);
};

const compareScoreRows = (
	left: EvaluationScoreView,
	right: EvaluationScoreView,
	column: ScoreSortColumn,
	direction: ScoreSortDirection,
): number => {
	if (column === "model") {
		const compared = left.displayName.localeCompare(right.displayName);
		return direction === "asc" ? compared : -compared;
	}
	if (column === "notes") {
		const compared = scoreNotes(left).localeCompare(scoreNotes(right));
		return direction === "asc" ? compared : -compared;
	}
	return compareScoreNumber(left[column], right[column], direction);
};

const compareScoreNumber = (
	left: number | null,
	right: number | null,
	direction: ScoreSortDirection,
): number => {
	if (left === null && right === null) {
		return 0;
	}
	if (left === null) {
		return 1;
	}
	if (right === null) {
		return -1;
	}
	const compared = left - right;
	return direction === "asc" ? compared : -compared;
};

const scoreNotes = (row: EvaluationScoreView): string => {
	return `${row.pros} ${row.cons} ${row.notes}`.trim().toLowerCase();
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
	return toggleRow(selected, key, additive);
};
