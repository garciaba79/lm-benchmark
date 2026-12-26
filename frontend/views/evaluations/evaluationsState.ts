import type { ScoreSortColumn, ScoreSortDirection } from "./formatReport.ts";

export type EvaluationDetailTab = "overview" | "scores";

interface EvaluationsViewState {
	query: string;
	selected: Record<string, string[]>;
	scrollTop: number;
	sortColumn: ScoreSortColumn | null;
	sortDirection: ScoreSortDirection;
	tab: EvaluationDetailTab;
}

const state: EvaluationsViewState = {
	query: "",
	selected: {},
	scrollTop: 0,
	sortColumn: null,
	sortDirection: "asc",
	tab: "overview",
};

export const reportSelectionKey = (
	scenarioId: string,
	provider: string,
	model: string,
): string => {
	return `${scenarioId}|${provider}|${model}`;
};

export const readEvaluationQuery = (): string => {
	return state.query;
};

export const readEvaluationSelection = (key: string): string[] => {
	return [...(state.selected[key] ?? [])];
};

export const readEvaluationScroll = (): number => {
	return state.scrollTop;
};

export const readEvaluationSort = (): {
	column: ScoreSortColumn | null;
	direction: ScoreSortDirection;
} => {
	return { column: state.sortColumn, direction: state.sortDirection };
};

export const readEvaluationTab = (): EvaluationDetailTab => {
	return state.tab;
};

export const writeEvaluationQuery = (query: string): void => {
	state.query = query;
};

export const writeEvaluationSelection = (
	key: string,
	selected: readonly string[],
): void => {
	state.selected[key] = [...selected];
};

export const writeEvaluationScroll = (scrollTop: number): void => {
	state.scrollTop = scrollTop;
};

export const writeEvaluationSort = (
	column: ScoreSortColumn | null,
	direction: ScoreSortDirection,
): void => {
	state.sortColumn = column;
	state.sortDirection = direction;
};

export const writeEvaluationTab = (tab: EvaluationDetailTab): void => {
	state.tab = tab;
};
