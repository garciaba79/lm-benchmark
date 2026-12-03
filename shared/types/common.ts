/**
 * Fields used by more than one collection.
 *
 * `DocumentId` is the UUID stored in MongoDB `_id`. The backend assigns it
 * with `crypto.randomUUID()`. The frontend reads it.
 */

export type DocumentId = string;

export enum DocumentSource {
	File = "file",
}

export interface ScenarioVersionRef {
	scenario: string;
	created: string;
}

export interface ResultRef {
	scenario: string;
	key: string;
	created: string;
}

export interface ChatTurn {
	role: string;
	content: string;
}

export interface InferenceSettings {
	context_length?: number;
	temperature?: number;
	top_p?: number;
	top_k?: number;
	repeat_penalty?: number;
	reasoning_effort?: string;
	[key: string]: unknown;
}

export interface TestInfo {
	name?: string;
	description?: string;
	test?: string;
	system?: string;
	system_prompt?: string | false;
	[key: string]: unknown;
}

export interface ScenarioSettingsSnapshot {
	test: TestInfo | null;
	system_prompt: string | null;
	inference: InferenceSettings | null;
}
