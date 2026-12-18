/**
 * Public scenario list and editor payloads.
 * One row is one live scenario document.
 */

export const scenarioListFilters = [
	"active",
	"inactive",
	"deleted",
	"all",
] as const;

export type ScenarioListFilter = (typeof scenarioListFilters)[number];

export const scenarioEvaluationStatuses = [
	"complete",
	"partial",
	"unstarted",
] as const;

export type ScenarioEvaluationStatus =
	(typeof scenarioEvaluationStatuses)[number];

/** Completed when every active model has an evaluation. Unstarted when none do. */
export const scenarioEvaluationStatus = (
	evaluated: number,
	activeModels: number,
): ScenarioEvaluationStatus => {
	if (evaluated <= 0 || activeModels <= 0) {
		return "unstarted";
	}
	if (evaluated >= activeModels) {
		return "complete";
	}
	return "partial";
};

export interface ScenarioListItem {
	id: string;
	/** Business key. Category and name, such as `agentic/expense builder`. */
	scenario: string;
	name: string;
	description: string;
	category: string;
	/** Same text shown under the name. */
	path: string;
	contextSize: number | null;
	questionCount: number;
	/** Results stored for active models. */
	resultCount: number;
	/** Active models in the catalog. The same count on every row. */
	activeModelCount: number;
	/** Active models named by the Settings evaluation model's score or evaluation. */
	evaluation: ScenarioEvaluationStatus;
	active: boolean;
}

export interface ScenarioListPayload {
	filter: ScenarioListFilter;
	retentionDays: number;
	scenarios: ScenarioListItem[];
}

export const purgeScopes = ["expired", "all"] as const;

export type PurgeScope = (typeof purgeScopes)[number];

export interface ScenarioQuestionView {
	number: number;
	text: string;
}

/** One scenario document, including an inactive one. */
export interface ScenarioDetail {
	id: string;
	scenario: string;
	name: string;
	description: string;
	category: string;
	path: string;
	created: string;
	systemPrompt: string;
	questions: ScenarioQuestionView[];
	contextSize: number | null;
	active: boolean;
	retentionDays: number;
}

export interface ScenarioDraft {
	name: string;
	description: string;
	category: string;
	systemPrompt: string;
	questions: string[];
	/** Null clears the stored context size. */
	contextSize: number | null;
}

export interface ScenarioCategory {
	name: string;
	/** Scenarios that use this category, excluding the one being edited. */
	count: number;
}

export type InferenceControl = "number" | "text";

export interface InferenceOption {
	key: string;
	control: InferenceControl;
	step: number | null;
	min: number | null;
	max: number | null;
	defaultValue: string | number | null;
}

export interface InferenceOptionsPayload {
	available: boolean;
	options: InferenceOption[];
}
