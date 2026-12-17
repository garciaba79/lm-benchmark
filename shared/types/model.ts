import type {
	DocumentId,
	DocumentSource,
	InferenceSettings,
} from "./common.js";

export interface ModelProfile {
	key: string;
	display_name: string | null;
	params: string | null;
	quant: string | null;
	bits_per_weight: number | null;
	size_gb: number | null;
	architecture: string | null;
	publisher: string | null;
	format: string | null;
	max_context_length: number | null;
	/** Total parameter count. Taken from the display name, then the params label. */
	params_number: number | null;
}

/** Current LM Studio catalog. One document per model key. Not versioned. */
export interface ModelDocument extends ModelProfile {
	_id: DocumentId;
	active: boolean;
	position: number;
	source?: DocumentSource;
}

/** Model fields copied onto a result at the time of the run. */
export interface ModelSnapshot extends ModelProfile {
	context_length: number | null;
	inference: InferenceSettings;
}
