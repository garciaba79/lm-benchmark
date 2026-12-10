import type {
	DocumentId,
	DocumentSource,
	InferenceSettings,
	ScenarioSettingsSnapshot,
	ScenarioVersionRef,
} from "./common.js";
import type { ModelSnapshot } from "./model.js";

export interface TranscriptMessage {
	role: "user" | "assistant";
	content: string;
	stats_line?: string;
}

/**
 * One transcript. Identity for a snapshot is scenario, model key, and
 * created. `_id` is the UUID for this document.
 */
export interface ResultDocument {
	_id: DocumentId;
	scenario: string;
	key: string;
	created: string;
	finished_ms: number;
	file: string;
	model: ModelSnapshot;
	display_name?: string | null;
	test?: string;
	context_length?: number | null;
	system_prompt?: string | null;
	messages?: TranscriptMessage[];
	inference?: InferenceSettings;
	questions?: string[];
	scenario_version?: ScenarioVersionRef | null;
	scenario_settings?: ScenarioSettingsSnapshot;
	/** ISO time. Set while this transcript is marked for deletion. */
	deleted_at?: string | null;
	source?: DocumentSource;
}
