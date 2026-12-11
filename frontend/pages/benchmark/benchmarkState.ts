export type BenchmarkMode = "update" | "refresh";

export interface BenchmarkViewState {
	mode: BenchmarkMode;
	scenarioQuery: string;
	modelQuery: string;
	scenarioIds: string[];
	modelKeys: string[];
	scrollTop: number;
}

const state: BenchmarkViewState = {
	mode: "update",
	scenarioQuery: "",
	modelQuery: "",
	scenarioIds: [],
	modelKeys: [],
	scrollTop: 0,
};

export const readBenchmarkView = (): BenchmarkViewState => {
	return {
		mode: state.mode,
		scenarioQuery: state.scenarioQuery,
		modelQuery: state.modelQuery,
		scenarioIds: [...state.scenarioIds],
		modelKeys: [...state.modelKeys],
		scrollTop: state.scrollTop,
	};
};

export const writeBenchmarkView = (
	patch: Partial<BenchmarkViewState>,
): void => {
	if (patch.mode) {
		state.mode = patch.mode;
	}
	if (patch.scenarioQuery !== undefined) {
		state.scenarioQuery = patch.scenarioQuery;
	}
	if (patch.modelQuery !== undefined) {
		state.modelQuery = patch.modelQuery;
	}
	if (patch.scenarioIds) {
		state.scenarioIds = [...patch.scenarioIds];
	}
	if (patch.modelKeys) {
		state.modelKeys = [...patch.modelKeys];
	}
	if (patch.scrollTop !== undefined) {
		state.scrollTop = patch.scrollTop;
	}
};
