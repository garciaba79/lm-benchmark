/**
 * Public scenario list served to the Scenarios page.
 * One row is the current copy of a scenario path.
 */

export const scenarioListFilters = ["active", "deleted", "all"] as const;

export type ScenarioListFilter = (typeof scenarioListFilters)[number];

export type ScenarioInferenceLabel = "default" | "custom";

export interface ScenarioListItem {
	id: string;
	scenario: string;
	name: string;
	description: string;
	version: number;
	inference: ScenarioInferenceLabel;
	active: boolean;
	deletedAt: string | null;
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
	file: string;
	text: string;
}

/** The current unmarked copy of one scenario. */
export interface ScenarioDetail {
	id: string;
	scenario: string;
	name: string;
	description: string;
	version: number;
	created: string;
	systemPrompt: string;
	questions: ScenarioQuestionView[];
	inference: ScenarioInferenceLabel;
	inferenceValues: Record<string, string | number>;
	/** True when a result records this copy's created time. */
	used: boolean;
	retentionDays: number;
}

export interface ScenarioDraft {
	name: string;
	description: string;
	systemPrompt: string;
	questions: string[];
	inference: Record<string, string | number> | null;
	/** Omitted leaves the stored context size unchanged. Null clears it. */
	contextSize?: number | null;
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
