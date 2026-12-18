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

/** One live scenario document. The business key is `scenario`. */
export interface ScenarioDocument {
	_id: DocumentId;
	scenario: string;
	name: string;
	description: string;
	ready: boolean;
	status: ScenarioStatus;
	/** Older documents may still carry this. New saves do not write it. */
	mode?: ScenarioMode;
	last_run: string | null;
	created: string;
	category: string | null;
	scenario_name: string;
	catalog: boolean;
	position?: number | null;
	questions?: string[];
	test?: TestInfo | null;
	system_prompt?: string | null;
	/** Scenario context size. General inference settings are not stored here. */
	context_size?: number | null;
	/** Older documents may still carry this. New saves do not write it. */
	inference?: InferenceSettings | null;
	helper_summary?: string;
	historic_models?: ModelProfile[];
	evaluation_section?: string;
	results_placeholder?: boolean;
	/**
	 * False while the scenario is inactive. Missing means active unless
	 * `deleted_at` is set. Retention still uses `deleted_at`.
	 */
	active?: boolean;
	/** Question folder this document was synced from. Null for a scenario added in the app. */
	folder?: string | null;
	/** `editor` scenarios are not removed when the question folder is absent. */
	origin?: "folder" | "editor";
	/** ISO time. Set while this scenario is inactive. Retention uses this age. */
	deleted_at?: string | null;
	source?: DocumentSource;
}
