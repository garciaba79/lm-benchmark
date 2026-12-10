import type { DocumentId, DocumentSource } from "./common.js";

export enum MetaName {
	ScenariosHelper = "scenarios_helper",
	ScenarioCatalog = "scenario_catalog",
	Hardware = "hardware",
	AppInfo = "app_info",
	PurgedScenarios = "purged_scenarios",
}

export interface HelperMetaDocument {
	_id: DocumentId;
	name: MetaName.ScenariosHelper;
	helper_summary: string;
	source?: DocumentSource;
}

export interface CatalogMetaDocument {
	_id: DocumentId;
	name: MetaName.ScenarioCatalog;
	saved_at: string;
	source?: DocumentSource;
}

export interface HardwareMetaDocument {
	_id: DocumentId;
	name: MetaName.Hardware;
	installed_ram_gb: number | null;
	installed_vram_gb: number | null;
	ram_spill_threshold_percent: number | null;
	base_ram_gb: number | null;
	collected_at: string | null;
	source?: DocumentSource;
}

/**
 * Scenario paths removed by purge. `pnpm scenarios` does not insert them again.
 * Question files stay on disk.
 */
export interface PurgedScenariosMetaDocument {
	_id: DocumentId;
	name: MetaName.PurgedScenarios;
	ids: string[];
}

/** Refresh time for the model catalog. Written after a successful models save. */
export interface AppInfoMetaDocument {
	_id: DocumentId;
	name: MetaName.AppInfo;
	last_models_refresh: string;
	source?: DocumentSource;
}

export type MetaDocument =
	| HelperMetaDocument
	| CatalogMetaDocument
	| HardwareMetaDocument
	| AppInfoMetaDocument
	| PurgedScenariosMetaDocument;
