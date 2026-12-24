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

export interface EvaluationScoreView {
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
