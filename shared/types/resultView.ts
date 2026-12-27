/**
 * Read models for the Results page.
 * Routes use the scenario business key. Stored identity stays scenario + model key.
 */

export interface ResultIndexModel {
	key: string;
	displayName: string;
}

export interface ResultIndexEvaluation {
	provider: string;
	model: string;
	created: string;
}

export interface ResultIndexScenario {
	id: string;
	scenario: string;
	name: string;
	models: ResultIndexModel[];
	evaluations: ResultIndexEvaluation[];
}

export interface ResultIndex {
	newest: {
		scenario: string;
		key: string;
	} | null;
	scenarios: ResultIndexScenario[];
}

export interface ResultTurnView {
	role: "user" | "assistant";
	content: string;
	statsLine: string | null;
}

export interface ResultView {
	id: string;
	scenario: string;
	name: string;
	key: string;
	displayName: string;
	finished: string | null;
	totalSeconds: number | null;
	avgTps: number | null;
	contextUsed: number | null;
	contextLength: number | null;
	inference: Record<string, unknown> | null;
	systemPrompt: string | null;
	messages: ResultTurnView[];
}
