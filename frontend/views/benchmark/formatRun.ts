import type { TFunction } from "i18next";
import type { BenchmarkModelRow, BenchmarkScenarioRow } from "shared/types";
import type { BenchmarkChoice } from "./benchmarkState.ts";

export type PairStatus = "none" | "partial" | "complete";
export type SortDirection = "asc" | "desc";
export type ScenarioSortKey = "name" | "status" | "description" | "lastRun";
export type ModelSortKey = "name" | "status";

export interface ScenarioLine extends BenchmarkScenarioRow {
	status: PairStatus;
}

export interface ModelLine extends BenchmarkModelRow {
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

export const scopeRows = <T>(
	rows: readonly T[],
	checked: readonly string[],
	idOf: (row: T) => string,
): T[] => {
	if (checked.length === 0) {
		return [...rows];
	}
	const wanted = new Set(checked);
	return rows.filter((row) => wanted.has(idOf(row)));
};

export const scenarioLines = (
	scenarios: readonly BenchmarkScenarioRow[],
	models: readonly BenchmarkModelRow[],
): ScenarioLine[] => {
	const lines: ScenarioLine[] = [];
	for (const scenario of scenarios) {
		const keys = new Set(scenario.resultModelKeys);
		let hits = 0;
		for (const model of models) {
			if (keys.has(model.key)) {
				hits += 1;
			}
		}
		lines.push({
			...scenario,
			status: pairStatus(hits, models.length),
		});
	}
	return lines;
};

export const modelLines = (
	models: readonly BenchmarkModelRow[],
	scenarios: readonly BenchmarkScenarioRow[],
): ModelLine[] => {
	const lines: ModelLine[] = [];
	for (const model of models) {
		let hits = 0;
		for (const scenario of scenarios) {
			if (scenario.resultModelKeys.includes(model.key)) {
				hits += 1;
			}
		}
		lines.push({
			...model,
			status: pairStatus(hits, scenarios.length),
		});
	}
	return lines;
};

export const selectionCoverage = (
	scenarios: readonly BenchmarkScenarioRow[],
	models: readonly BenchmarkModelRow[],
	anyChecked: boolean,
): SelectionCoverage => {
	let storedCount = 0;
	for (const scenario of scenarios) {
		const keys = new Set(scenario.resultModelKeys);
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
	};
};

export const statusSummary = (
	coverage: SelectionCoverage,
	t: TFunction,
): string => {
	const lead = leadSentence(coverage, t);
	const scenarios = countPhrase(
		coverage.scenarioCount,
		t("pages.benchmark.oneScenario"),
		t("pages.benchmark.manyScenarios", { count: coverage.scenarioCount }),
	);
	const models = countPhrase(
		coverage.modelCount,
		t("pages.benchmark.oneModel"),
		t("pages.benchmark.manyModels", { count: coverage.modelCount }),
	);
	const counts = t("pages.benchmark.counts", {
		scenarios,
		models,
		percent: coverage.percent,
	});
	return `${lead} ${counts}`;
};

export const actionLine = (
	choice: BenchmarkChoice,
	coverage: SelectionCoverage,
	t: TFunction,
): string => {
	if (choice === "missing" && coverage.complete) {
		return t("pages.benchmark.actionComplete");
	}
	if (choice === "missing") {
		return t("pages.benchmark.actionMissing");
	}
	return t("pages.benchmark.actionAll");
};

export interface MissingLine {
	id: string;
	name: string;
	items: string[];
}

export const missingLines = (
	scenarios: readonly BenchmarkScenarioRow[],
	models: readonly BenchmarkModelRow[],
): MissingLine[] => {
	const orderedScenarios = [...scenarios].sort((left, right) =>
		compareText(left.name, right.name),
	);
	const orderedModels = [...models].sort((left, right) =>
		compareText(left.displayName, right.displayName),
	);
	const lines: MissingLine[] = [];
	for (const scenario of orderedScenarios) {
		const keys = new Set(scenario.resultModelKeys);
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

export const formatLastRun = (
	value: string | null,
	now: number,
	t: TFunction,
): string => {
	if (!value) {
		return t("pages.benchmark.noLastRun");
	}
	const then = Date.parse(value);
	if (!Number.isFinite(then)) {
		return value;
	}
	const elapsed = now - then;
	if (elapsed < 60_000) {
		return t("pages.benchmark.justNow");
	}
	const minutes = Math.floor(elapsed / 60_000);
	if (minutes < 60) {
		const key =
			minutes === 1 ? "pages.benchmark.minute" : "pages.benchmark.minutes";
		return t(key, { count: minutes });
	}
	const hours = Math.floor(minutes / 60);
	if (hours < 48) {
		const key = hours === 1 ? "pages.benchmark.hour" : "pages.benchmark.hours";
		return t(key, { count: hours });
	}
	const days = Math.floor(hours / 24);
	const key = days === 1 ? "pages.benchmark.day" : "pages.benchmark.days";
	return t(key, { count: days });
};

export const sameIds = (
	left: readonly string[],
	right: readonly string[],
): boolean => {
	if (left.length !== right.length) {
		return false;
	}
	for (let index = 0; index < left.length; index += 1) {
		if (left[index] !== right[index]) {
			return false;
		}
	}
	return true;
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

const leadSentence = (coverage: SelectionCoverage, t: TFunction): string => {
	const selected = coverage.anyChecked;
	if (coverage.storedCount === 0 || coverage.totalPairs === 0) {
		return selected
			? t("pages.benchmark.leadNoneSelected")
			: t("pages.benchmark.leadNone");
	}
	if (coverage.complete) {
		return selected
			? t("pages.benchmark.leadAllSelected")
			: t("pages.benchmark.leadAll");
	}
	return selected
		? t("pages.benchmark.leadSomeSelected")
		: t("pages.benchmark.leadSome");
};

const countPhrase = (count: number, one: string, many: string): string => {
	if (count === 1) {
		return one;
	}
	return many;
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
	return lastRunMillis(left.lastRun) - lastRunMillis(right.lastRun);
};

const compareModel = (
	left: ModelLine,
	right: ModelLine,
	key: ModelSortKey,
): number => {
	if (key === "name") {
		return compareText(left.displayName, right.displayName);
	}
	return statusRank[left.status] - statusRank[right.status];
};

const lastRunMillis = (value: string | null): number => {
	if (!value) {
		return Number.NEGATIVE_INFINITY;
	}
	const parsed = Date.parse(value);
	if (!Number.isFinite(parsed)) {
		return Number.NEGATIVE_INFINITY;
	}
	return parsed;
};
