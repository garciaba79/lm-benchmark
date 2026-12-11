/**
 * Catalog for the Benchmark page.
 * Scenarios are the current copies that are not marked for deletion.
 * Models are the active LM Studio models stored in MongoDB.
 */

export interface BenchmarkScenarioRow {
	id: string;
	scenario: string;
	name: string;
	description: string;
	version: number;
	hasResult: boolean;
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
