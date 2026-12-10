import type {
	DocumentId,
	DocumentSource,
	InferenceSettings,
	TestInfo,
} from "./common.js";
import type { ModelProfile } from "./model.js";

export enum ScenarioMode {
	None = "none",
	Update = "update",
	Refresh = "refresh",
}

export const scenarioModes: readonly ScenarioMode[] = [
	ScenarioMode.None,
	ScenarioMode.Update,
	ScenarioMode.Refresh,
];

export enum ScenarioStatus {
	None = "none",
	Partial = "partial",
	Complete = "complete",
}

export function asScenarioMode(value: unknown): ScenarioMode {
	if (
		value === ScenarioMode.None ||
		value === ScenarioMode.Update ||
		value === ScenarioMode.Refresh
	) {
		return value;
	}
	return ScenarioMode.Update;
}

export function asScenarioStatus(value: unknown): ScenarioStatus {
	if (
		value === ScenarioStatus.None ||
		value === ScenarioStatus.Partial ||
		value === ScenarioStatus.Complete
	) {
		return value;
	}
	return ScenarioStatus.None;
}

/** One saved state of a scenario. The newest `created` is current. */
export interface ScenarioDocument {
	_id: DocumentId;
	scenario: string;
	name: string;
	description: string;
	ready: boolean;
	status: ScenarioStatus;
	mode: ScenarioMode;
	last_run: string | null;
	created: string;
	category: string | null;
	scenario_name: string;
	catalog: boolean;
	position?: number | null;
	questions?: string[];
	test?: TestInfo | null;
	system_prompt?: string | null;
	inference?: InferenceSettings | null;
	helper_summary?: string;
	historic_models?: ModelProfile[];
	evaluation_section?: string;
	results_placeholder?: boolean;
	/** ISO time. Set while this copy is marked for deletion. */
	deleted_at?: string | null;
	source?: DocumentSource;
}
