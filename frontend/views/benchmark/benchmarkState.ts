export type BenchmarkChoice = "missing" | "all";
export type ScenarioStatusFilter = "complete" | "partial" | "none";

export interface BenchmarkViewState {
	choice: BenchmarkChoice;
	scenarioQuery: string;
	scenarioStatus: ScenarioStatusFilter | null;
	modelQuery: string;
	scenarioIds: string[];
	modelKeys: string[];
	scrollTop: number;
}

const state: BenchmarkViewState = {
	choice: "missing",
	scenarioQuery: "",
	scenarioStatus: null,
	modelQuery: "",
	scenarioIds: [],
	modelKeys: [],
	scrollTop: 0,
};

export const readBenchmarkView = (): BenchmarkViewState => {
	return {
		choice: state.choice,
		scenarioQuery: state.scenarioQuery,
		scenarioStatus: state.scenarioStatus,
		modelQuery: state.modelQuery,
		scenarioIds: [...state.scenarioIds],
		modelKeys: [...state.modelKeys],
		scrollTop: state.scrollTop,
	};
};

export const writeBenchmarkView = (
	patch: Partial<BenchmarkViewState>,
): void => {
	if (patch.choice) {
		state.choice = patch.choice;
	}
	if (patch.scenarioQuery !== undefined) {
		state.scenarioQuery = patch.scenarioQuery;
	}
	if (patch.scenarioStatus !== undefined) {
		state.scenarioStatus = patch.scenarioStatus;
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
