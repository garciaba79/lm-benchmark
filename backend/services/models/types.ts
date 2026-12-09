export type RawModel = {
	key: string | null;
	display_name: string | null;
	params: string | null;
	quant: string | null;
	bits_per_weight: number | null;
	size_gb: number;
	architecture: string | null;
	publisher: string | null;
	format: string | null;
	max_context_length: number | null;
};

export type ActiveModel = RawModel & {
	paramEstimate: number | null;
};

export type ModelSort = {
	reverseParams: boolean;
	reverseName: boolean;
	reverseSize: boolean;
};
