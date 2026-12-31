import type { DocumentId, DocumentSource } from "./common.js";

export enum MetaName {
	ScenarioCatalog = "scenario_catalog",
	Hardware = "hardware",
	AppInfo = "app_info",
	PurgedScenarios = "purged_scenarios",
	Schema = "schema",
}

/** Schema version written on the schema meta document and on every JSON export. */
export const schemaVersion = 1;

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

/**
 * One schema document. Created when it is missing.
 * `exported_at` is set when a JSON export writes this metadata.
 */
export interface SchemaMetaDocument {
	_id: DocumentId;
	name: MetaName.Schema;
	schema_version: number;
	app_version: string;
	exported_at: string | null;
}

/** Metadata included in every benchmark JSON export. */
export interface SchemaMetadata {
	schema_version: number;
	app_version: string;
	exported_at: string;
}

export type MetaDocument =
	| CatalogMetaDocument
	| HardwareMetaDocument
	| AppInfoMetaDocument
	| PurgedScenariosMetaDocument
	| SchemaMetaDocument;
