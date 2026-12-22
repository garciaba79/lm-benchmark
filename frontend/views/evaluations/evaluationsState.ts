interface EvaluationsViewState {
	query: string;
	selected: Record<string, string[]>;
	scrollTop: number;
}

const state: EvaluationsViewState = {
	query: "",
	selected: {},
	scrollTop: 0,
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
