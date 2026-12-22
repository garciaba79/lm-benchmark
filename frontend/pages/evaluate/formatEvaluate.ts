import type { TFunction } from "i18next";
import type { EvaluateModelRow, EvaluateScenarioRow } from "shared/types";
import type {
	EvaluateChoice,
	ModelSortKey,
	ScenarioSortKey,
	SortDirection,
} from "./evaluateState.ts";

export type PairStatus = "none" | "partial" | "complete";

export interface ScenarioLine extends EvaluateScenarioRow {
	status: PairStatus;
}

export interface ModelLine extends EvaluateModelRow {
	status: PairStatus;
}

export interface SelectionCoverage {
	scenarioCount: number;
	modelCount: number;
	storedCount: number;
	totalPairs: number;
	anyChecked: boolean;
	complete: boolean;
	percent: number;
	replacedRows: number;
}

const statusRank: Record<PairStatus, number> = {
	none: 0,
	partial: 1,
	complete: 2,
};

export const pairStatus = (hits: number, total: number): PairStatus => {
	if (total === 0 || hits === 0) {
		return "none";
	}
	if (hits === total) {
		return "complete";
	}
	return "partial";
};

export const scenarioLines = (
	scenarios: readonly EvaluateScenarioRow[],
	models: readonly EvaluateModelRow[],
): ScenarioLine[] => {
	return scenarios.map((scenario) => {
		const keys = new Set(scenario.currentScoreKeys);
		let hits = 0;
		for (const model of models) {
			if (keys.has(model.key)) {
				hits += 1;
			}
		}
		return { ...scenario, status: pairStatus(hits, models.length) };
	});
};

export const modelLines = (
	models: readonly EvaluateModelRow[],
	scenarios: readonly EvaluateScenarioRow[],
): ModelLine[] => {
	return models.map((model) => {
		let hits = 0;
		for (const scenario of scenarios) {
			if (scenario.currentScoreKeys.includes(model.key)) {
				hits += 1;
			}
		}
		return { ...model, status: pairStatus(hits, scenarios.length) };
	});
};

export const selectionCoverage = (
	scenarios: readonly EvaluateScenarioRow[],
	models: readonly EvaluateModelRow[],
	anyChecked: boolean,
): SelectionCoverage => {
	let storedCount = 0;
	let replacedRows = 0;
	for (const scenario of scenarios) {
		const keys = new Set(scenario.currentScoreKeys);
		replacedRows += scenario.storedScoreCount;
		for (const model of models) {
			if (keys.has(model.key)) {
				storedCount += 1;
			}
		}
	}
	const totalPairs = scenarios.length * models.length;
	const complete = totalPairs > 0 && storedCount === totalPairs;
	const percent =
		totalPairs === 0 ? 0 : Math.round((storedCount / totalPairs) * 100);
	return {
		scenarioCount: scenarios.length,
		modelCount: models.length,
		storedCount,
		totalPairs,
		anyChecked,
		complete,
		percent,
		replacedRows,
	};
};

export interface VisibleSelection<T> {
	rows: T[];
	blocked: boolean;
}

// No checks means the whole catalog. Checks mean the checked rows still on screen.
// Checks that the filter hides do not become "run everything".
export const visibleSelection = <T>(
	catalog: readonly T[],
	checked: readonly string[],
	visible: readonly T[],
	idOf: (row: T) => string,
): VisibleSelection<T> => {
	if (checked.length === 0) {
		return { rows: [...catalog], blocked: false };
	}
	const wanted = new Set(checked);
	const rows = visible.filter((row) => wanted.has(idOf(row)));
	return { rows, blocked: rows.length === 0 };
};

export const statusSummary = (
	coverage: SelectionCoverage,
	t: TFunction,
): string => {
	const lead = leadSentence(coverage, t);
	const scenarios =
		coverage.scenarioCount === 1
			? t("pages.evaluate.oneScenario")
			: t("pages.evaluate.manyScenarios", { count: coverage.scenarioCount });
	const models =
		coverage.modelCount === 1
			? t("pages.evaluate.oneModel")
			: t("pages.evaluate.manyModels", { count: coverage.modelCount });
	const counts = t("pages.evaluate.counts", {
		scenarios,
		models,
		percent: coverage.percent,
	});
	return `${lead} ${counts}`;
};

export const actionLine = (
	choice: EvaluateChoice,
	coverage: SelectionCoverage,
	t: TFunction,
): string => {
	if (choice === "missing" && coverage.complete) {
		return t("pages.evaluate.actionComplete");
	}
	if (choice === "missing") {
		return t("pages.evaluate.actionMissing");
	}
	return t("pages.evaluate.actionAll");
};

export interface MissingLine {
	id: string;
	name: string;
	items: string[];
}

export const missingLines = (
	scenarios: readonly EvaluateScenarioRow[],
	models: readonly EvaluateModelRow[],
): MissingLine[] => {
	const orderedScenarios = [...scenarios].sort((left, right) =>
		compareText(left.name, right.name),
	);
	const orderedModels = [...models].sort((left, right) =>
		compareText(left.displayName, right.displayName),
	);
	const lines: MissingLine[] = [];
	for (const scenario of orderedScenarios) {
		const keys = new Set(scenario.currentScoreKeys);
		const items: string[] = [];
		for (const model of orderedModels) {
			if (!keys.has(model.key)) {
				items.push(model.displayName);
			}
		}
		if (items.length === 0) {
			continue;
		}
		lines.push({ id: scenario.scenario, name: scenario.name, items });
	}
	return lines;
};

export const requestCount = (
	scenarios: readonly EvaluateScenarioRow[],
	models: readonly EvaluateModelRow[],
	choice: EvaluateChoice,
	batchSize: number,
): number => {
	if (batchSize < 1) {
		return 0;
	}
	let batches = 0;
	for (const scenario of scenarios) {
		const results = new Set(scenario.resultModelKeys);
		const current = new Set(scenario.currentScoreKeys);
		let send = 0;
		for (const model of models) {
			if (!results.has(model.key)) {
				continue;
			}
			if (choice === "missing" && current.has(model.key)) {
				continue;
			}
			send += 1;
		}
		if (send > 0) {
			batches += Math.ceil(send / batchSize);
		}
	}
	return batches;
};

export const sortScenarios = (
	rows: readonly ScenarioLine[],
	key: ScenarioSortKey,
	direction: SortDirection,
): ScenarioLine[] => {
	const sorted = [...rows];
	sorted.sort((left, right) => {
		const primary = compareScenario(left, right, key);
		const directed = direction === "asc" ? primary : -primary;
		if (directed !== 0) {
			return directed;
		}
		return compareText(left.name, right.name);
	});
	return sorted;
};

export const sortModels = (
	rows: readonly ModelLine[],
	key: ModelSortKey,
	direction: SortDirection,
): ModelLine[] => {
	const sorted = [...rows];
	sorted.sort((left, right) => {
		const primary = compareModel(left, right, key);
		const directed = direction === "asc" ? primary : -primary;
		if (directed !== 0) {
			return directed;
		}
		return compareText(left.displayName, right.displayName);
	});
	return sorted;
};

export const formatLastEvaluated = (
	value: string | null,
	now: number,
	t: TFunction,
): string => {
	if (!value) {
		return t("pages.evaluate.noLastRun");
	}
	const then = Date.parse(value);
	if (!Number.isFinite(then)) {
		return value;
	}
	const elapsed = now - then;
	if (elapsed < 60_000) {
		return t("pages.evaluate.justNow");
	}
	const minutes = Math.floor(elapsed / 60_000);
	if (minutes < 60) {
		const key =
			minutes === 1 ? "pages.evaluate.minute" : "pages.evaluate.minutes";
		return t(key, { count: minutes });
	}
	const hours = Math.floor(minutes / 60);
	if (hours < 48) {
		const key = hours === 1 ? "pages.evaluate.hour" : "pages.evaluate.hours";
		return t(key, { count: hours });
	}
	const days = Math.floor(hours / 24);
	const key = days === 1 ? "pages.evaluate.day" : "pages.evaluate.days";
	return t(key, { count: days });
};

export const toggleId = (ids: readonly string[], id: string): string[] => {
	if (ids.includes(id)) {
		return ids.filter((item) => item !== id);
	}
	return [...ids, id];
};

export const addVisible = (
	ids: readonly string[],
	visible: readonly string[],
): string[] => {
	const next = [...ids];
	for (const id of visible) {
		if (!next.includes(id)) {
			next.push(id);
		}
	}
	return next;
};

export const removeVisible = (
	ids: readonly string[],
	visible: readonly string[],
): string[] => {
	const hidden = new Set(visible);
	return ids.filter((id) => !hidden.has(id));
};

export const matchesQuery = (haystack: string, query: string): boolean => {
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return true;
	}
	return haystack.toLowerCase().includes(needle);
};

export const nextSort = <T extends string>(
	current: T,
	direction: SortDirection,
	key: T,
): { key: T; direction: SortDirection } => {
	if (current === key) {
		return { key, direction: direction === "asc" ? "desc" : "asc" };
	}
	return { key, direction: "asc" };
};

const leadSentence = (coverage: SelectionCoverage, t: TFunction): string => {
	const selected = coverage.anyChecked;
	if (coverage.storedCount === 0 || coverage.totalPairs === 0) {
		return selected
			? t("pages.evaluate.leadNoneSelected")
			: t("pages.evaluate.leadNone");
	}
	if (coverage.complete) {
		return selected
			? t("pages.evaluate.leadAllSelected")
			: t("pages.evaluate.leadAll");
	}
	return selected
		? t("pages.evaluate.leadSomeSelected")
		: t("pages.evaluate.leadSome");
};

const compareText = (left: string, right: string): number => {
	return left.localeCompare(right, undefined, { sensitivity: "base" });
};

const compareScenario = (
	left: ScenarioLine,
	right: ScenarioLine,
	key: ScenarioSortKey,
): number => {
	if (key === "name") {
		return compareText(left.name, right.name);
	}
	if (key === "description") {
		return compareText(left.description, right.description);
	}
	if (key === "status") {
		return statusRank[left.status] - statusRank[right.status];
	}
	return compareText(left.lastEvaluated ?? "", right.lastEvaluated ?? "");
};

const compareModel = (
	left: ModelLine,
	right: ModelLine,
	key: ModelSortKey,
): number => {
	if (key === "status") {
		return statusRank[left.status] - statusRank[right.status];
	}
	return compareText(left.displayName, right.displayName);
};
