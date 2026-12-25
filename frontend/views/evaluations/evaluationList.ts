import type {
	EvaluationListItem,
	EvaluationListPair,
	PinRef,
} from "shared/types";
import { evaluationChoiceLabel } from "../../code/evaluationChoices.ts";

export const evaluationSortKeys = [
	"name",
	"status",
	"models",
	"topScore",
	"evaluated",
] as const;

export type EvaluationSortKey = (typeof evaluationSortKeys)[number];

export type SortDirection = "asc" | "desc";

const sortStorageKey = "lm-benchmark.evaluations.listSort";

export const readEvaluationListSort = (): {
	key: EvaluationSortKey;
	direction: SortDirection;
} => {
	const fallback = { key: "name" as const, direction: "asc" as const };
	try {
		const raw = sessionStorage.getItem(sortStorageKey);
		if (!raw) {
			return fallback;
		}
		const parsed = JSON.parse(raw) as {
			key?: unknown;
			direction?: unknown;
		};
		if (!isSortKey(parsed.key) || !isSortDirection(parsed.direction)) {
			return fallback;
		}
		return { key: parsed.key, direction: parsed.direction };
	} catch {
		return fallback;
	}
};

export const writeEvaluationListSort = (
	key: EvaluationSortKey,
	direction: SortDirection,
): void => {
	try {
		sessionStorage.setItem(sortStorageKey, JSON.stringify({ key, direction }));
	} catch {
		// The browser refused session storage. The sort still follows this visit.
	}
};

export const evaluationRowId = (row: EvaluationListItem): string => {
	return `${row.id}::${row.provider}::${encodeURIComponent(row.model)}`;
};

export const sameEvaluation = (
	row: EvaluationListItem,
	ref: PinRef,
): boolean => {
	return (
		row.scenario === ref.scenario &&
		row.provider === ref.provider &&
		row.model === ref.model
	);
};

export const sortEvaluationPairs = (
	pairs: readonly EvaluationListPair[],
): EvaluationListPair[] => {
	const next = [...pairs];
	next.sort((left, right) => {
		const label = evaluationChoiceLabel(left.provider, left.model);
		const other = evaluationChoiceLabel(right.provider, right.model);
		return label.localeCompare(other, undefined, { sensitivity: "base" });
	});
	return next;
};

/** Settings pair when it has a table. Otherwise the first pair in label order. */
export const preferredEvaluationPair = (
	pairs: readonly EvaluationListPair[],
	provider: string,
	model: string,
): EvaluationListPair | null => {
	if (pairs.length === 0) {
		return null;
	}
	const match = pairs.find(
		(pair) => pair.provider === provider && pair.model === model,
	);
	return match ?? pairs[0] ?? null;
};

export const filterEvaluationRows = (
	rows: readonly EvaluationListItem[],
	query: string,
	categories: readonly string[],
): EvaluationListItem[] => {
	const allowed = new Set(categories);
	const byCategory =
		allowed.size === 0 ? rows : rows.filter((row) => allowed.has(row.category));
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [...byCategory];
	}
	return byCategory.filter((row) => {
		const haystack = [row.name, row.scenario, row.description, row.category]
			.join(" ")
			.toLowerCase();
		return haystack.includes(needle);
	});
};

export const sortEvaluationRows = (
	rows: readonly EvaluationListItem[],
	key: EvaluationSortKey,
	direction: SortDirection,
): EvaluationListItem[] => {
	const next = [...rows];
	next.sort((left, right) => {
		const compared = compareRows(left, right, key);
		const directed = direction === "asc" ? compared : -compared;
		if (directed !== 0) {
			return directed;
		}
		const name = left.name.localeCompare(right.name, undefined, {
			sensitivity: "base",
		});
		if (name !== 0) {
			return name;
		}
		return left.scenario.localeCompare(right.scenario, undefined, {
			sensitivity: "base",
		});
	});
	return next;
};

const compareRows = (
	left: EvaluationListItem,
	right: EvaluationListItem,
	key: EvaluationSortKey,
): number => {
	if (key === "status") {
		return statusRank(left.status) - statusRank(right.status);
	}
	if (key === "models") {
		if (left.scoredModels !== right.scoredModels) {
			return left.scoredModels - right.scoredModels;
		}
		return left.answeredModels - right.answeredModels;
	}
	if (key === "topScore") {
		return compareScore(left.topScore, right.topScore);
	}
	if (key === "evaluated") {
		return left.evaluated.localeCompare(right.evaluated);
	}
	return left.name.localeCompare(right.name, undefined, {
		sensitivity: "base",
	});
};

const statusRank = (status: EvaluationListItem["status"]): number => {
	if (status === "partial") {
		return 1;
	}
	if (status === "complete") {
		return 2;
	}
	return 0;
};

const compareScore = (left: number | null, right: number | null): number => {
	if (left === null && right === null) {
		return 0;
	}
	if (left === null) {
		return -1;
	}
	if (right === null) {
		return 1;
	}
	return left - right;
};

const isSortKey = (value: unknown): value is EvaluationSortKey => {
	return evaluationSortKeys.some((key) => key === value);
};

const isSortDirection = (value: unknown): value is SortDirection => {
	return value === "asc" || value === "desc";
};
