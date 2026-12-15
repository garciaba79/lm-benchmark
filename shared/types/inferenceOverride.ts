import type { DocumentId } from "./common.js";

/** One overridden inference field. Names come from LM Studio. */
export type InferenceValue = string | number | boolean;

/**
 * Present only when the user has set a value that differs from LM Studio.
 * `inference` holds those fields and no others.
 */
export interface InferenceOverrideDocument {
	_id: DocumentId;
	scenario: string;
	key: string;
	inference: Record<string, InferenceValue>;
	updated: string;
}
