import type { ScenarioEvaluationStatus, ScenarioListItem } from "shared/types";

export const scenarioSortKeys = [
	"name",
	"description",
	"questions",
	"results",
	"evaluation",
	"status",
] as const;

export type ScenarioSortKey = (typeof scenarioSortKeys)[number];

export type SortDirection = "asc" | "desc";

const scenarioSortStorageKey = "lm-benchmark.scenarios.sort";

export const readScenarioSort = (): {
	key: ScenarioSortKey;
	direction: SortDirection;
} => {
	const fallback = { key: "name" as const, direction: "asc" as const };
	try {
		const raw = sessionStorage.getItem(scenarioSortStorageKey);
		if (!raw) {
			return fallback;
		}
		const parsed = JSON.parse(raw) as {
			key?: unknown;
			direction?: unknown;
		};
		if (!isScenarioSortKey(parsed.key) || !isSortDirection(parsed.direction)) {
			return fallback;
		}
		return { key: parsed.key, direction: parsed.direction };
	} catch {
		return fallback;
	}
};

export const writeScenarioSort = (
	key: ScenarioSortKey,
	direction: SortDirection,
): void => {
	try {
		sessionStorage.setItem(
			scenarioSortStorageKey,
			JSON.stringify({ key, direction }),
		);
	} catch {
		// The browser refused session storage. The sort still follows this visit.
	}
};

const isScenarioSortKey = (value: unknown): value is ScenarioSortKey => {
	return scenarioSortKeys.some((key) => key === value);
};

const isSortDirection = (value: unknown): value is SortDirection => {
	return value === "asc" || value === "desc";
};

export const sortScenarios = (
	scenarios: readonly ScenarioListItem[],
	key: ScenarioSortKey,
	direction: SortDirection,
): ScenarioListItem[] => {
	const next = [...scenarios];
	next.sort((left, right) => {
		const compared = compareScenarios(left, right, key);
		if (direction === "asc") {
			return compared;
		}
		return -compared;
	});
	return next;
};

export const filterScenarios = (
	scenarios: readonly ScenarioListItem[],
	query: string,
	categories: readonly string[],
): ScenarioListItem[] => {
	const allowed = new Set(categories);
	const byCategory =
		allowed.size === 0
			? scenarios
			: scenarios.filter((scenario) => allowed.has(scenario.category));
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [...byCategory];
	}
	return byCategory.filter((scenario) => {
		const haystack = [
			scenario.name,
			scenario.scenario,
			scenario.description,
			scenario.category,
		]
			.join(" ")
			.toLowerCase();
		return haystack.includes(needle);
	});
};

const compareScenarios = (
	left: ScenarioListItem,
	right: ScenarioListItem,
	key: ScenarioSortKey,
): number => {
	if (key === "questions") {
		return left.questionCount - right.questionCount;
	}
	if (key === "results") {
		return left.resultCount - right.resultCount;
	}
	if (key === "evaluation") {
		return evaluationRank(left.evaluation) - evaluationRank(right.evaluation);
	}
	return sortText(left, key).localeCompare(sortText(right, key), undefined, {
		sensitivity: "base",
	});
};

const evaluationRank = (status: ScenarioEvaluationStatus): number => {
	if (status === "partial") {
		return 1;
	}
	if (status === "complete") {
		return 2;
	}
	return 0;
};

const sortText = (scenario: ScenarioListItem, key: ScenarioSortKey): string => {
	if (key === "name") {
		return scenario.name;
	}
	if (key === "description") {
		return scenario.description;
	}
	if (key === "status") {
		return scenario.active ? "active" : "inactive";
	}
	return "";
};
