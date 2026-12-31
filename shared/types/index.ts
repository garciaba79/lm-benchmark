/**
 * Shared types for the backend and the frontend.
 * Collection files describe MongoDB documents. `appSettings.ts` is the stored
 * settings document. `settings.ts` is the public payload for the Settings page.
 *
 * Each document stores its UUID in `_id`. Field names match the stored documents.
 * The frontend imports this folder as `shared/types`. Backend files import
 * a relative path that ends in `.js`, because Node resolves the TypeScript
 * source through that specifier and does not read the Vite alias.
 */

export type {
	AppSettingsDocument,
	CloudProviderId,
	ColorMode,
	ConsoleFilterSetting,
	ConsoleSettings,
	ConsoleSourceSettings,
	ConsoleTheme,
	EvaluationProviderId,
	ProviderSettings,
	SecretCipher,
} from "./appSettings.js";
export {
	cloudProviderIds,
	colorModes,
	consoleFilters,
	consoleHeightLimits,
	consoleThemes,
	consoleTimerLimits,
	defaultConsoleSettings,
	evaluationProviderIds,
	settingsDocumentName,
	settingsNumberLimits,
} from "./appSettings.js";
export type {
	BenchmarkCatalog,
	BenchmarkModelRow,
	BenchmarkScenarioRow,
} from "./benchmarkView.js";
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
export type {
	EvaluateCatalog,
	EvaluateModelRow,
	EvaluateScenarioRow,
} from "./evaluateView.js";
export type { EvaluationDocument, UsageCounts } from "./evaluation.js";
export type {
	EvaluationIndex,
	EvaluationIndexPair,
	EvaluationIndexScenario,
	EvaluationList,
	EvaluationListItem,
	EvaluationListPair,
	EvaluationListStatus,
	EvaluationReport,
	EvaluationReportStats,
	EvaluationScoreView,
	EvaluationTurnView,
} from "./evaluationView.js";
export { evaluationListStatuses } from "./evaluationView.js";
export type {
	ClearSection,
	EventDocument,
	EventKind,
	EventLevel,
	EventSource,
	FeedEvent,
	FeedFrame,
} from "./event.js";
export {
	clearSections,
	eventKinds,
	eventLevels,
	eventSources,
} from "./event.js";
export type {
	InferenceApply,
	InferenceField,
	InferenceFieldControl,
	InferenceFieldsPayload,
	InferenceGroup,
	InferenceSource,
} from "./inferenceFields.js";
export {
	inferenceApplies,
	inferenceControls,
	inferenceGroups,
	inferenceSources,
} from "./inferenceFields.js";
export type {
	InferenceOverrideDocument,
	InferenceValue,
} from "./inferenceOverride.js";
export {
	type CancelReason,
	cancelReasons,
	type JobDocument,
	type JobProgress,
	JobState,
	JobType,
} from "./job.js";
export {
	type AppInfoMetaDocument,
	type CatalogMetaDocument,
	type HardwareMetaDocument,
	type MetaDocument,
	MetaName,
	type PurgedScenariosMetaDocument,
	type SchemaMetaDocument,
	type SchemaMetadata,
	schemaVersion,
} from "./meta.js";
export type {
	ModelDocument,
	ModelProfile,
	ModelSnapshot,
} from "./model.js";
export type {
	ModelFilter,
	ModelListPayload,
	ModelOverview,
	ModelView,
} from "./modelView.js";
export { modelFilters } from "./modelView.js";
export type {
	NotificationDocument,
	NotificationLevel,
} from "./notification.js";
export { notificationLevels } from "./notification.js";
export type { PinDocument, PinKind, PinRef } from "./pin.js";
export { pinKinds, pinLimit, pinRefKey } from "./pin.js";
export type {
	ResultDocument,
	TranscriptMessage,
} from "./result.js";
export type {
	ResultIndex,
	ResultIndexEvaluation,
	ResultIndexModel,
	ResultIndexScenario,
	ResultTurnView,
	ResultView,
} from "./resultView.js";
export {
	asScenarioMode,
	asScenarioStatus,
	type ScenarioDocument,
	ScenarioMode,
	ScenarioStatus,
	scenarioModes,
} from "./scenario.js";
export {
	isDocumentId,
	nextScenarioKey,
	normalizeCategory,
	normalizeScenarioName,
	scenarioKey,
	scenarioPath,
} from "./scenarioKey.js";
export type {
	InferenceControl,
	InferenceOption,
	InferenceOptionsPayload,
	PurgeScope,
	ScenarioCategory,
	ScenarioDetail,
	ScenarioDraft,
	ScenarioEvaluationStatus,
	ScenarioListFilter,
	ScenarioListItem,
	ScenarioListPayload,
	ScenarioQuestionView,
} from "./scenarioView.js";
export {
	purgeScopes,
	scenarioEvaluationStatus,
	scenarioListFilters,
} from "./scenarioView.js";
export type {
	ScoreBody,
	ScoreDocument,
	ScoreRow,
} from "./score.js";
export type {
	ScenarioPromptPayload,
	SettingsBenchmarkStatus,
	SettingsEvaluationStatus,
	SettingsLmStudioStatus,
	SettingsModelChoice,
	SettingsModelList,
	SettingsMongoStatus,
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
