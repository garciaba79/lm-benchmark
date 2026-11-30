export type EvaluateOptions = {
	dryRun?: boolean;
	force?: boolean;
	scenario?: string;
	batchSize?: number;
};

export type ChatMessage = {
	role: string;
	content: string;
};

export type UsageCounts = {
	requests: number;
	prompt_tokens: number;
	completion_tokens: number;
	total_tokens: number;
};

export type ModelScore = {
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
};

export type ResultsDocument = {
	version: number;
	scenario: string;
	judge_model: string;
	summary: string;
	takeaways: string[];
	practical: string[];
	notes: string[];
	models: ModelScore[];
};

export type ParsedEvaluation = {
	summary: string;
	takeaways: string[];
	practical: string[];
	notes: string[];
	models: unknown[];
};

export type PublicResults = {
	summary: string;
	takeaways: string[];
	practical: string[];
	notes: string[];
	models: ModelScore[];
};
