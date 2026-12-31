export const messages = {
	config: {
		repoRootMissing: (start: string) =>
			`Repository root was not found above ${start}. Expected a package.json named lm-benchmark.`,
		expectedPositive: (name: string) => `${name} must be a positive number.`,
		expectedPositiveInt: (name: string) =>
			`${name} must be a positive whole number.`,
		expectedPercent: (name: string) =>
			`${name} must be greater than 0 and at most 100.`,
		expectedNonEmpty: (name: string) => `${name} is empty.`,
		invalidMode: (name: string, value: string) =>
			`${name} must be none, update, or refresh. Received ${value}.`,
	},
	files: {
		missing: (filePath: string) => `Missing required file: ${filePath}`,
		failedToLoad: (filePath: string, error: string) =>
			`Failed to load ${filePath}: ${error}`,
	},
	helper: {
		invalidScenario: (scenarioId: string) =>
			`Invalid scenario id: ${scenarioId}`,
	},
	models: {
		fetching: (url: string) => `Fetching models from ${url} ...`,
		fetchFailed: (error: string) => `Failed to fetch models: ${error}`,
		wrote: (count: number) =>
			`Wrote ${count} active models to the models collection.`,
		replaced:
			"Models currently in LM Studio are active. Models that are no longer listed stay in the database and are marked inactive.",
		handEdits:
			"Nothing is deleted. A model that reappears becomes active again.",
		dryRun: (url: string) =>
			`DRY RUN — would fetch models from ${url} and replace the active model list. No request will be sent and no records will be written.`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		notAList: (filePath: string) =>
			`${filePath} must be a list of model records.`,
		saveFailed: (error: string) =>
			`Failed to write the active model list: ${error}`,
		missing: "Missing model.",
		invalidFilter: "Filter must be active, inactive, or all.",
		unavailable: "The model list is unavailable.",
	},
	pins: {
		invalid: "The pin is invalid.",
		missing: "That pin is not stored.",
		unavailable: "Pins are unavailable.",
	},
	inference: {
		invalidBody: "The inference override is invalid.",
		missing: "That inference override is not stored.",
		unavailable: "Inference overrides are unavailable.",
		saveFailed: "Inference settings could not be saved.",
		deleteFailed: "The inference override could not be deleted.",
	},
	scenarios: {
		folderMissing: (dir: string) => `No ${dir}/ folder found.`,
		wroteJson: (count: number) =>
			`Wrote ${count} scenarios to the scenarios collection.`,
		defaultMode: (mode: string) => `Default mode for new scenarios: ${mode}`,
		dryRun: (dir: string) =>
			`DRY RUN — would scan ${dir} and rewrite the scenario catalog. No records will be written.`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		saveFailed: (error: string) =>
			`Failed to write the scenario files: ${error}`,
		invalidFilter: "Filter must be active, inactive, deleted, or all.",
		missing: "Missing scenario.",
		unavailable: "The scenario list is unavailable.",
		invalidPurge: "Purge must be expired or all.",
		invalidDraft: "A scenario requires a name and category.",
		keyTaken: "A scenario already uses that category and name.",
		inactive: "This scenario is inactive.",
		saveUnavailable: "The scenario could not be saved.",
		skippedDeleted: (scenarioId: string) =>
			`Skipped ${scenarioId}. It is marked for deletion.`,
	},
	import: {
		unknownOption: (option: string) => `Unknown option: ${option}`,
		jsonOptionMissing: "Option --json needs a file or folder path.",
		jsonMissing: (filePath: string, error: string) =>
			`Could not read ${filePath}: ${error}`,
		jsonInvalid: (filePath: string, error: string) =>
			`${filePath} is not valid JSON: ${error}`,
		jsonNotObject: (filePath: string) =>
			`${filePath} must be a benchmark export object.`,
		jsonList: (name: string) => `${name} must be a list of documents.`,
		metadataMissing: "The export metadata is missing.",
		metadataInvalid: "The export metadata is incomplete.",
		schemaUnsupported: (found: number, supported: number) =>
			`This export uses schema version ${found}. This app reads schema version ${supported}. Documents were not migrated.`,
	},
	export: {
		unknownOption: (option: string) => `Unknown option: ${option}`,
		pathOptionMissing: "Option --path needs a folder.",
		pathNotDirectory: (directory: string) => `${directory} is not a folder.`,
		secretsOmitted: "The export contained a secret and was not written.",
	},
	settings: {
		unknownOption: (option: string) => `Unknown option: ${option}`,
		listening: (port: number) => `API listening on http://127.0.0.1:${port}`,
		invalidBody: "Settings update was not recognized.",
		invalidColorMode: "Color mode must be light, dark, or auto.",
		invalidLanguage: "Language must be en.",
		invalidProvider:
			"Provider must be grok_api, openai, gemini, anthropic, or lm_studio.",
		invalidLmStudioUrl: "LM Studio address is not a valid URL.",
		invalidKey: "The API key is empty.",
		invalidModel: "The model id is not valid.",
		expectedPositive: (name: string) => `${name} must be a positive number.`,
		expectedPositiveInt: (name: string) =>
			`${name} must be a positive whole number.`,
		expectedPercent: (name: string) =>
			`${name} must be greater than 0 and at most 100.`,
		keyNotSet: (label: string) => `Set the ${label} API key in Settings.`,
		keyUnreadable: (label: string) =>
			`The saved ${label} API key could not be read. Enter it again in Settings.`,
		modelNotSet: (label: string) => `Set the ${label} model in Settings.`,
		modelListFailed: (label: string, error: string) =>
			`${label} model list failed: ${error}`,
		storageUnavailable: "Settings storage is unavailable.",
		invalidConsole: "Console settings were not recognized.",
		invalidPrompt: "The scenario prompt was not recognized.",
		promptUnavailable: "The scenario prompt is unavailable.",
		promptSaveFailed: "The scenario prompt could not be saved.",
		expectedRange: (name: string, min: number, max: number) =>
			`${name} must be from ${min} to ${max}.`,
		expectedNonNegativeInt: (name: string) =>
			`${name} must be a whole number, 0 or greater.`,
	},
	maintenance: {
		scenariosRemoved: (count: number) =>
			`Removed ${count} deleted ${count === 1 ? "scenario" : "scenarios"}.`,
		modelsRemoved: (count: number) =>
			`Removed ${count} inactive ${count === 1 ? "model" : "models"}.`,
		scenariosFailed: (error: string) =>
			`Expired scenario cleanup failed: ${error}`,
		modelsFailed: (error: string) => `Inactive model cleanup failed: ${error}`,
		failed: (error: string) => `Cleanup failed: ${error}`,
	},
	notifications: {
		modelsUpdated: (count: number) =>
			`${count} ${count === 1 ? "model" : "models"} updated`,
		modelsFailed: "Models update failed",
		modelsInterrupted: "Models update interrupted",
		stoppedBeforeSave: "Stopped before the catalog was saved.",
		savedBeforeStop: (count: number) =>
			`${count} ${count === 1 ? "model was" : "models were"} saved before it stopped.`,
		scenariosUpdated: (count: number) =>
			`${count} ${count === 1 ? "scenario" : "scenarios"} added or changed`,
		scenariosFailed: "Scenarios update failed",
		scenariosInterrupted: "Scenarios update interrupted",
		scenariosLeft: (count: number) =>
			`${count} ${count === 1 ? "scenario" : "scenarios"} left the catalog.`,
		benchmarkCompleted: "Benchmark completed",
		benchmarkFailed: "Benchmark failed",
		benchmarkInterrupted: "Benchmark interrupted",
		resultsSaved: (count: number) =>
			`${count} ${count === 1 ? "result" : "results"} saved.`,
		stoppedAfterResults: (count: number) =>
			`Stopped after ${count} ${count === 1 ? "result" : "results"}.`,
		evaluationCompleted: "Evaluation completed",
		evaluationFailed: "Evaluation failed",
		evaluationInterrupted: "Evaluation interrupted",
		modelsScored: (count: number) =>
			`${count} ${count === 1 ? "model" : "models"} scored.`,
		stoppedAfterScores: (count: number) =>
			`Stopped after ${count} ${count === 1 ? "model was" : "models were"} scored.`,
		recordFailed: (error: string) => `Failed to record notification: ${error}`,
		invalidBody: "The notification request was not recognized.",
		notFound: "That notification is not available.",
		storageUnavailable: "Notification storage is unavailable.",
	},
	jobs: {
		busy: "A workflow is running. Wait for it to finish.",
	},
	benchmark: {
		unavailable: "Benchmark data is unavailable.",
	},
	evaluations: {
		unavailable: "Evaluation data is unavailable.",
		notFound: "That evaluation is not available.",
		invalidBody: "The evaluation request was not recognized.",
	},
	results: {
		unavailable: "Result data is unavailable.",
		notFound: "That result is not available.",
		invalidBody: "The result request was not recognized.",
	},
	counts: {
		unavailable: "The counts are unavailable.",
	},
	events: {
		invalidBody: "The console request was not recognized.",
		notFound: "That console event is not available.",
		notRunning: "No workflow is running in the app.",
		storageUnavailable: "Console storage is unavailable.",
	},
	run: {
		noModelsLoaded: "No models currently loaded.",
		unloading: (count: number) => `Unloading ${count} loaded model(s)...`,
		unloadFailed: (error: string) =>
			`Warning: could not unload existing models: ${error}`,
		loading: (modelKey: string) => `  Loading ${modelKey} ...`,
		unloaded: (instanceId: string) => `  Unloaded ${instanceId}`,
		unloadInstanceFailed: (instanceId: string, error: string) =>
			`  Warning: could not unload ${instanceId}: ${error}`,
		scenariosJsonShape: "scenarios.json must be a list of scenario records",
		scenarioCatalogMissing: "The scenario catalog is missing.",
		modelsAvailable: (count: number) => `Models available: ${count}`,
		scenarioCount: (count: number) => `Scenarios: ${count}`,
		nothingToAsk: "Nothing to ask.",
		customInferenceOn: "Custom inference: on",
		customInferenceOff: "Custom inference: off (LMS defaults)",
		baseRam: (gb: string) => `Base RAM used: ${gb} GB`,
		dryRun:
			"DRY RUN — no models will be loaded and no results will be written\n",
		backfill: (count: number) =>
			`Added ${count} missing historic model record(s) for result files that already exist.`,
		modelHeader: (modelKey: string, count: number) =>
			`\n=== Model ${modelKey}  scenarios=${count} ===`,
		wouldRun: (name: string, context: string) =>
			`  Would run ${name} (context ${context})`,
		running: (name: string) => `  Running ${name}`,
		loadFailed: (modelKey: string, error: string) =>
			`  Failed to load ${modelKey}: ${error}`,
		leftUnchanged: "  Left existing results for this scenario unchanged.",
		context: (label: string) => `  Context ${label}`,
		questionError: (modelKey: string, name: string, error: string) =>
			`  Error with ${modelKey} on ${name}: ${error}`,
		wroteTranscript: (name: string) => `  Wrote ${name}`,
		updatedRootStats: () => "\nUpdated root stats.",
		updatingScenarioStatus: "\nUpdating scenario status...",
		scenariosRefreshFailed: (error: string) =>
			`Warning: could not refresh scenario status: ${error}`,
		done: (duration: string) => `\nDone in ${duration}`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		alreadyRunning: "A run is already in progress.",
		replyNotText: "The chat reply was missing or was not text.",
		cancelled: "Cancelled.",
		scenarioNotFound: (target: string) => `Scenario not found: ${target}`,
		scenarioOptionMissing: "Option --scenario needs a scenario id.",
		modelNotFound: (target: string) => `Model not found: ${target}`,
		modelOptionMissing: "Option --model needs a model key.",
		saveFailed: (error: string) => `Failed to write results: ${error}`,
		interrupted: "\n\nInterrupted by user (Ctrl-C).",
	},
	evaluate: {
		provider: (name: string, label: string) => `Provider: ${name} (${label})`,
		model: (model: string) => `Model: ${model}`,
		modelNotSet: "Model: not set",
		baseUrl: (url: string) => `Base URL: ${url}`,
		apiKey: (set: boolean) => `API key: ${set ? "set" : "missing"}`,
		keptPrevious: (problem: string) => `  Kept the previous scores. ${problem}`,
		requestFailed: (problem: string) => `  Request failed: ${problem}`,
		replyUnusable: (problem: string) => `  Reply was not usable: ${problem}`,
		wroteResults: (names: string) => `  Wrote ${names}`,
		updatedEvaluationStatus: "  Updated evaluation status.",
		noModelsJson: (dir: string) => `  No models.json in ${dir}, skipping.`,
		emptyModelsJson: (dir: string) =>
			`  Empty models.json in ${dir}, skipping.`,
		noResultFiles: (dir: string) =>
			`  No result files found in ${dir}, skipping.`,
		alreadyEvaluated: (count: number) =>
			`  All ${count} models already evaluated, skipping.`,
		evaluating: (count: number, batchSize: number) =>
			`  Evaluating ${count} model(s) in batches of ${batchSize}`,
		batch: (current: number, total: number, keys: string) =>
			`  Batch ${current}/${total}: ${keys}`,
		dryRunWouldSend: (count: number) =>
			`  [dry-run] Would send batch of ${count} models`,
		sendingBatch: (current: number) => `  Sending batch ${current}...`,
		batchComplete: (current: number) => `  Batch ${current} complete.`,
		dryRunSkipFiles: "  [dry-run] Skipping score writes",
		scenarioNotFound: (target: string) => `Scenario not found: ${target}`,
		batchSize: (size: number) => `Batch size: ${size}`,
		dryRun: "DRY RUN — no API calls will be made and no scores will be written",
		batchSizeInvalid: "Batch size must be at least 1.",
		backendLoadFailed: (error: string) => `Failed to load backend: ${error}`,
		noScenarios: "No scenarios found.",
		scenariosToProcess: (count: number) => `Scenarios to process: ${count}`,
		scenarioHeader: (rel: string) => `\n=== ${rel} ===`,
		scenarioError: (error: string) => `  Error: ${error}`,
		done: "\nDone.",
		apiUsage: "\nAPI usage:",
		usageRequests: (count: number) => `  Requests:          ${count}`,
		usagePromptTokens: (count: string) => `  Prompt tokens:     ${count}`,
		usageCompletionTokens: (count: string) => `  Completion tokens: ${count}`,
		usageTotalTokens: (count: string) => `  Total tokens:      ${count}`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		scenarioOptionMissing: "Option --scenario needs a scenario id.",
		modelOptionMissing: "Option --model needs a model key.",
		batchSizeOptionMissing: "Option --batch-size needs a whole number.",
		keyWarning: (text: string) => `Warning: ${text}`,
		alreadyRunning: "An evaluation is already in progress.",
		interrupted: "\n\nInterrupted by user (Ctrl-C).",
		cancelled: "Cancelled.",
		saveFailed: (error: string) => `Failed to write scores: ${error}`,
	},
} as const;
