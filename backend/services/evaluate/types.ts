import type { EvaluationProviderId } from "../../../shared/types/appSettings.js";
import type { UsageCounts } from "../../../shared/types/evaluation.js";
import type { ScoreBody, ScoreRow } from "../../../shared/types/score.js";

export type EvaluateOptions = {
	dryRun?: boolean;
	force?: boolean;
	scenario?: string;
	/** Business keys. Omit, with scenario, to score every eligible scenario. */
	scenarios?: string[];
	/** Active model keys. Omit to score every active model that has a result. */
	models?: string[];
	batchSize?: number;
	/** Saved provider. Omit to use the provider selected in Settings. */
	provider?: EvaluationProviderId;
	/** Saved model id. Omit to use the model saved for the provider. */
	model?: string;
};

export type { UsageCounts };
export type ModelScore = ScoreRow;

export type ChatMessage = {
	role: string;
	content: string;
};

export type ResultsDocument = ScoreBody;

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
