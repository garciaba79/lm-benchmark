/**
 * Catalog for the Evaluate page.
 * Scenarios are the copies that are not marked for deletion.
 * Models are the active models stored in MongoDB.
 * A model counts when its key is on the score table or in evaluated_keys.
 * A result link for an older result does not count.
 * A missing result link does not hide that key.
 */

export interface EvaluateScenarioRow {
	id: string;
	scenario: string;
	name: string;
	description: string;
	resultModelKeys: string[];
	currentScoreKeys: string[];
	storedScoreCount: number;
	lastEvaluated: string | null;
}

export interface EvaluateModelRow {
	id: string;
	key: string;
	displayName: string;
}

export interface EvaluateCatalog {
	provider: string;
	model: string;
	scenarios: EvaluateScenarioRow[];
	models: EvaluateModelRow[];
}
