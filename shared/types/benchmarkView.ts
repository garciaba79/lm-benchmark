/**
 * Catalog for the Benchmark page.
 * Scenarios are the copies that are not marked for deletion.
 * Models are the active models stored in MongoDB.
 * A result counts when any result document exists for that scenario and model.
 */

export interface BenchmarkScenarioRow {
	id: string;
	scenario: string;
	name: string;
	description: string;
	resultModelKeys: string[];
	lastRun: string | null;
}

export interface BenchmarkModelRow {
	id: string;
	key: string;
	displayName: string;
}

export interface BenchmarkCatalog {
	scenarios: BenchmarkScenarioRow[];
	models: BenchmarkModelRow[];
}
