import type { DocumentId, DocumentSource } from "./common.js";

export enum StatsScope {
	Scenario = "scenario",
	Root = "root",
}

export interface ScenarioStatRow {
	key: string;
	display_name: string | null;
	params: string | null;
	quant: string | null;
	size_gb: number | null;
	context: string | null;
	context_length: number | null;
	avg_tps: number;
	total_seconds: number;
	question_times: number[];
	scenario: string;
	file: string;
}

export interface RootStatRow {
	key: string;
	display_name: string | null;
	params: string | null;
	quant: string | null;
	size_gb: number | null;
	avg_tps: number;
	total_seconds: number;
	used_ram: boolean;
	peak_ram_gb: number | null;
	scenarios: string[];
}

export interface ScenarioStatsDocument {
	_id: DocumentId;
	scope: StatsScope.Scenario;
	scenario: string;
	run_time: string;
	overall_seconds?: number;
	models: ScenarioStatRow[];
	/** ISO time. Set while this scenario's stats are marked for deletion. */
	deleted_at?: string | null;
	source?: DocumentSource;
}

export interface RootStatsDocument {
	_id: DocumentId;
	scope: StatsScope.Root;
	scenario: null;
	run_time: string;
	models: RootStatRow[];
	source?: DocumentSource;
}

export type StatsDocument = ScenarioStatsDocument | RootStatsDocument;
