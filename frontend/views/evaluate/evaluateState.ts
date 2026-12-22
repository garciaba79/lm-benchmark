export type EvaluateChoice = "missing" | "all";
export type ScenarioStatusFilter = "complete" | "partial" | "none";
export type SortDirection = "asc" | "desc";
export type ScenarioSortKey =
	| "name"
	| "description"
	| "status"
	| "lastEvaluated";
export type ModelSortKey = "name" | "status";

export interface EvaluateViewState {
	provider: string;
	model: string;
	choice: EvaluateChoice;
	scenarioQuery: string;
	scenarioStatus: ScenarioStatusFilter | null;
	modelQuery: string;
	scenarioIds: string[];
	modelKeys: string[];
	scenarioSort: ScenarioSortKey;
	scenarioDirection: SortDirection;
	modelSort: ModelSortKey;
	modelDirection: SortDirection;
	scrollTop: number;
}

const state: EvaluateViewState = {
	provider: "",
	model: "",
	choice: "missing",
	scenarioQuery: "",
	scenarioStatus: null,
	modelQuery: "",
	scenarioIds: [],
	modelKeys: [],
	scenarioSort: "name",
	scenarioDirection: "asc",
	modelSort: "name",
	modelDirection: "asc",
	scrollTop: 0,
};

export const readEvaluateView = (): EvaluateViewState => {
	return {
		...state,
		scenarioIds: [...state.scenarioIds],
		modelKeys: [...state.modelKeys],
	};
};

export const writeEvaluateView = (patch: Partial<EvaluateViewState>): void => {
	if (patch.provider !== undefined) {
		state.provider = patch.provider;
	}
	if (patch.model !== undefined) {
		state.model = patch.model;
	}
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
	if (patch.scenarioIds !== undefined) {
		state.scenarioIds = [...patch.scenarioIds];
	}
	if (patch.modelKeys !== undefined) {
		state.modelKeys = [...patch.modelKeys];
	}
	if (patch.scenarioSort) {
		state.scenarioSort = patch.scenarioSort;
	}
	if (patch.scenarioDirection) {
		state.scenarioDirection = patch.scenarioDirection;
	}
	if (patch.modelSort) {
		state.modelSort = patch.modelSort;
	}
	if (patch.modelDirection) {
		state.modelDirection = patch.modelDirection;
	}
	if (patch.scrollTop !== undefined) {
		state.scrollTop = patch.scrollTop;
	}
};
