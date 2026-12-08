/**
 * Shared types for the backend and the frontend.
 * Collection files describe MongoDB documents. `settings.ts` is the read-only
 * status payload for the Settings page.
 *
 * Each document stores its UUID in `_id`. Field names match the stored documents.
 * The frontend imports this folder as `shared/types`. Backend files import
 * a relative path that ends in `.js`, because Node resolves the TypeScript
 * source through that specifier and does not read the Vite alias.
 */

export {
	type ChatTurn,
	type DocumentId,
	DocumentSource,
	type InferenceSettings,
	type ResultRef,
	type ScenarioSettingsSnapshot,
	type ScenarioVersionRef,
	type TestInfo,
} from "./common.js";
export type { EvaluationDocument, UsageCounts } from "./evaluation.js";
export { type JobDocument, JobState, JobType } from "./job.js";
export {
	type CatalogMetaDocument,
	type HardwareMetaDocument,
	type HelperMetaDocument,
	type MetaDocument,
	MetaName,
} from "./meta.js";
export type {
	ModelDocument,
	ModelProfile,
	ModelSnapshot,
} from "./model.js";
export type {
	ResultDocument,
	TranscriptMessage,
} from "./result.js";
export {
	asScenarioMode,
	asScenarioStatus,
	type ScenarioDocument,
	ScenarioMode,
	ScenarioStatus,
	scenarioModes,
} from "./scenario.js";
export type {
	ScoreBody,
	ScoreDocument,
	ScoreRow,
} from "./score.js";
export type {
	SettingsEndpointSource,
	SettingsJudgeStatus,
	SettingsLmStudioStatus,
	SettingsMongoStatus,
	SettingsOverride,
	SettingsPresence,
	SettingsProviderStatus,
	SettingsStatus,
} from "./settings.js";
export {
	type RootStatRow,
	type RootStatsDocument,
	type ScenarioStatRow,
	type ScenarioStatsDocument,
	type StatsDocument,
	StatsScope,
} from "./stats.js";
