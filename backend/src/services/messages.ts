export const messages = {
	config: {
		repoRootMissing: (root: string) =>
			`Repository root was not found at ${root}.`,
		expectedPositive: (name: string) => `${name} must be a positive number.`,
		expectedPositiveInt: (name: string) =>
			`${name} must be a positive whole number.`,
		expectedPercent: (name: string) =>
			`${name} must be greater than 0 and at most 100.`,
		expectedNonEmpty: (name: string) => `${name} is empty.`,
		invalidMode: (name: string, value: string) =>
			`${name} must be none, update, or refresh. Received ${value}.`,
		invalidBackend: (value: string) =>
			`Unknown EVAL_BACKEND: '${value}'. Options: grok_api, openai, gemini, anthropic, grok_cli.`,
		emptyEvalModel:
			"EVAL_MODEL is empty. Set the cloud model name in the service config.",
	},
	env: {
		invalidLmStudioUrl: (value: string) =>
			`LM_STUDIO_BASE_URL is not a valid URL: ${value}.`,
		invalidEvalBaseUrl: (value: string) =>
			`EVAL_BASE_URL is not a valid URL: ${value}.`,
		missingApiKey: (label: string, name: string) =>
			`${label} requires ${name} in .env.`,
	},
	files: {
		missing: (filePath: string) => `Missing required file: ${filePath}`,
		failedToLoad: (filePath: string, error: string) =>
			`Failed to load ${filePath}: ${error}`,
	},
	helper: {
		invalidScenario: (scenarioId: string) =>
			`Invalid scenario id: ${scenarioId}`,
		invalidJson: (filePath: string, error: string) =>
			`Failed to load ${filePath}: ${error}`,
		invalidRecord: (filePath: string) =>
			`${filePath} must be an object with a helper_summary string.`,
		wrote: (filePath: string) => `Wrote ${filePath}`,
		skippedFor: (name: string) => `Helper summary skipped for ${name}`,
		scenariosSkipped:
			"Helper summary skipped. scenarios.md was not given helper text.",
	},
	models: {
		fetching: (url: string) => `Fetching models from ${url} ...`,
		fetchFailed: (error: string) => `Failed to fetch models: ${error}`,
		wrote: (count: number, filePath: string) =>
			`Wrote ${count} models to ${filePath}`,
		replaced:
			"This replaced the active model list with the models currently in LM Studio.",
		handEdits:
			"Hand edits in that file are not kept. Edit it again after this refresh if you want to test a smaller set of models.",
		dryRun: (url: string) =>
			`DRY RUN — would fetch models from ${url} and replace the active model list. No request will be sent and no file will be written.`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		notAList: (filePath: string) =>
			`${filePath} must be a list of model records.`,
		saveFailed: (error: string) =>
			`Failed to write the active model list: ${error}`,
	},
	scenarios: {
		folderMissing: (dir: string) => `No ${dir}/ folder found.`,
		wroteJson: (count: number, filePath: string) =>
			`Wrote ${count} scenarios to ${filePath}`,
		wrote: (filePath: string) => `Wrote ${filePath}`,
		defaultMode: (mode: string) => `Default mode for new scenarios: ${mode}`,
		dryRun: (
			dir: string,
			jsonPath: string,
			markdownPath: string,
			url: string,
		) =>
			`DRY RUN — would scan ${dir} and rewrite ${jsonPath} and ${markdownPath}. A helper summary would be requested from ${url}. No request will be sent and no file will be written.`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		saveFailed: (error: string) =>
			`Failed to write the scenario files: ${error}`,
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
		modelsAvailable: (count: number) => `Models available: ${count}`,
		scenarioCount: (count: number) => `Scenarios: ${count}`,
		customInferenceOn: "Custom inference: on",
		customInferenceOff: "Custom inference: off (LMS defaults)",
		baseRam: (gb: string) => `Base RAM used: ${gb} GB`,
		dryRun:
			"DRY RUN — no models will be loaded and no result files will be written\n",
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
		updatedRootStats: (jsonPath: string, mdPath: string) =>
			`\nUpdated ${jsonPath} and ${mdPath}`,
		generatingHelpers: "\nGenerating helper summaries...",
		updatingScenarioStatus: "\nUpdating scenario status...",
		scenariosRefreshFailed: (error: string) =>
			`Warning: could not run scenarios.py: ${error}`,
		scenariosScriptMissing:
			"\nNote: scenarios.py not found, scenario status not refreshed.",
		done: (duration: string) => `\nDone in ${duration}`,
		unknownOption: (option: string) => `Unknown option: ${option}`,
		alreadyRunning: "A run is already in progress.",
		scenarioNotFound: (target: string) => `Scenario not found: ${target}`,
		scenarioOptionMissing: "Option --scenario needs a scenario id.",
		forceModeInvalid: (value: string) =>
			`Option --force-mode must be none, update, or refresh. Received ${value}.`,
		saveFailed: (error: string) => `Failed to write result files: ${error}`,
		helperSkipped: (name: string) => `  Helper summary skipped for ${name}`,
		interrupted: "\n\nInterrupted by user (Ctrl-C).",
		unloadingAfterInterrupt: "Unloading any loaded models...",
		shutdownComplete: "Shutdown complete.",
	},
	evaluate: {
		backend: (name: string, label: string) => `Backend: ${name} (${label})`,
		model: (model: string) => `Model: ${model}`,
		baseUrl: (url: string) => `Base URL: ${url}`,
		apiKey: (name: string, set: boolean) =>
			`API key: ${name} (${set ? "set" : "missing"})`,
		keptPrevious: (problem: string) => `  Kept the previous scores. ${problem}`,
		requestFailed: (problem: string) => `  Request failed: ${problem}`,
		replyUnusable: (problem: string) => `  Reply was not usable: ${problem}`,
		wroteResults: (names: string) => `  Wrote ${names}`,
		updatedEvaluationStatus: "  Updated evaluation status in test.md",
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
		dryRunSkipFiles: "  [dry-run] Skipping result files",
		scenarioNotFound: (target: string) => `Scenario not found: ${target}`,
		batchSize: (size: number) => `Batch size: ${size}`,
		dryRun:
			"DRY RUN — no API calls will be made and no result files will be written",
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
		batchSizeOptionMissing: "Option --batch-size needs a whole number.",
		keyWarning: (text: string) => `Warning: ${text}`,
		grokCliUnavailable:
			"grok_cli is not available in the Node evaluate command.",
		alreadyRunning: "An evaluation is already in progress.",
		saveFailed: (error: string) => `Failed to write evaluation files: ${error}`,
	},
} as const;
