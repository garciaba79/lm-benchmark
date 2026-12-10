import type { DocumentId, DocumentSource, ResultRef } from "./common.js";

export interface ScoreRow {
	key: string;
	avg_tps: number | null;
	correctness: number | null;
	quality: number | null;
	task_understanding: number | null;
	instruction_following: number | null;
	usefulness: number | null;
	faithfulness: number | null;
	pros: string;
	cons: string;
	notes: string;
}

/** Judge table before it is stored. */
export interface ScoreBody {
	version: number;
	scenario: string;
	judge_model: string;
	provider?: string;
	summary: string;
	takeaways: string[];
	practical: string[];
	notes: string[];
	models: ScoreRow[];
}

/** One dated judge table. `results` links the scored transcripts. */
export interface ScoreDocument extends ScoreBody {
	_id: DocumentId;
	created: string;
	results?: ResultRef[];
	/** ISO time. Set while this score table is marked for deletion. */
	deleted_at?: string | null;
	source?: DocumentSource;
}
