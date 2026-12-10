import type {
	ChatTurn,
	DocumentId,
	DocumentSource,
	ResultRef,
} from "./common.js";

export interface UsageCounts {
	requests: number;
	prompt_tokens: number;
	completion_tokens: number;
	total_tokens: number;
}

/**
 * One judge conversation. A service write sets `results`. An imported
 * conversation may omit that list.
 */
export interface EvaluationDocument {
	_id: DocumentId;
	scenario: string;
	model: string;
	provider?: string;
	file: string;
	updated: number;
	created: string;
	messages: ChatTurn[];
	evaluated_keys: string[];
	final_complete?: boolean;
	usage?: UsageCounts;
	results?: ResultRef[];
	/** ISO time. Set while this conversation is marked for deletion. */
	deleted_at?: string | null;
	source?: DocumentSource;
}
