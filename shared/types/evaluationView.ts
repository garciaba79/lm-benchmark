/**
 * Read models for the Evaluations page.
 * Routes use the scenario document UUID. Stored identity stays the business key.
 */

export interface EvaluationIndexPair {
	provider: string;
	model: string;
	created: string;
}

export interface EvaluationIndexScenario {
	id: string;
	scenario: string;
	name: string;
	pairs: EvaluationIndexPair[];
}

export interface EvaluationIndex {
	newest: {
		scenarioId: string;
		provider: string;
		model: string;
	} | null;
	scenarios: EvaluationIndexScenario[];
}

/**
 * List status for one evaluation model.
 * `complete` is shown as "completed".
 */
export const evaluationListStatuses = [
	"complete",
	"partial",
	"unstarted",
] as const;

export type EvaluationListStatus = (typeof evaluationListStatuses)[number];

export interface EvaluationListPair {
	provider: string;
	model: string;
}

/** One stored score table on an active scenario. */
export interface EvaluationListItem {
	id: string;
	scenario: string;
	name: string;
	description: string;
	category: string;
	provider: string;
	model: string;
	status: EvaluationListStatus;
	/** Active models with a result that are named on the table or in evaluated_keys. */
	scoredModels: number;
	/** Active models that have a result for this scenario. */
	answeredModels: number;
	topScore: number | null;
	/** ISO time the score table was stored. */
	evaluated: string;
}

export interface EvaluationList {
	pairs: EvaluationListPair[];
	rows: EvaluationListItem[];
}

export interface EvaluationScoreView {
	id: string;
	key: string;
	displayName: string;
	subtitle: string;
	avgTps: number | null;
	correctness: number | null;
	quality: number | null;
	taskUnderstanding: number | null;
	instructionFollowing: number | null;
	usefulness: number | null;
	faithfulness: number | null;
	pros: string;
	cons: string;
	notes: string;
}

export interface EvaluationTurnView {
	role: string;
	kind: "markdown" | "json";
	content: string;
}

export interface EvaluationReportStats {
	scoredModels: number;
	answeredModels: number;
	topCorrectness: number | null;
	topName: string;
	fastestTps: number | null;
	fastestName: string;
	totalSeconds: number | null;
	evaluated: string;
}

export interface EvaluationReport {
	id: string;
	scenario: string;
	name: string;
	provider: string;
	model: string;
	summary: string;
	takeaways: string[];
	practical: string[];
	notes: string[];
	usageRequests: number | null;
	usagePromptTokens: number | null;
	usageCompletionTokens: number | null;
	usageTokens: number | null;
	stats: EvaluationReportStats;
	rows: EvaluationScoreView[];
	messages: EvaluationTurnView[];
}
