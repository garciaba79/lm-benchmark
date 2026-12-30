/**
 * Seed, parse, and merge the settings document.
 * A PUT omits a secret to leave it, sends a new value to replace it, or clears it.
 */

import os from "node:os";
import {
	type AppSettingsDocument,
	type CloudProviderId,
	type ColorMode,
	type ConsoleFilterSetting,
	type ConsoleSettings,
	type ConsoleTheme,
	cloudProviderIds,
	colorModes,
	consoleFilters,
	consoleHeightLimits,
	consoleThemes,
	consoleTimerLimits,
	defaultConsoleSettings,
	type EvaluationProviderId,
	evaluationProviderIds,
	type SecretCipher,
	settingsDocumentName,
	settingsNumberLimits,
} from "../../../shared/types/appSettings.js";
import { messages } from "../messages.js";
import { isHttpUrl, stripTrailingSlashes } from "../utils.js";
import { isSecretCipher } from "./secretBox.js";

export class SettingsError extends Error {
	status: number;

	constructor(message: string, status = 400) {
		super(message);
		this.name = "SettingsError";
		this.status = status;
	}
}

export type SecretChange =
	| { action: "keep" }
	| { action: "clear" }
	| { action: "set"; value: string };

export type SettingsPatch = {
	appearance?: { colorMode: ColorMode };
	language?: "en";
	evaluation?: {
		provider?: EvaluationProviderId;
		batchSize?: number;
		timeoutSeconds?: number;
		maxTokens?: number;
	};
	providers?: Partial<
		Record<CloudProviderId, { model?: string; secret: SecretChange }>
	>;
	lmStudio?: {
		baseUrl?: string;
		evaluationModel?: string;
		summaryModel?: string;
		token: SecretChange;
	};
	benchmark?: {
		chatTimeoutSeconds?: number;
		defaultContextLength?: number;
		installedRamGb?: number;
		installedVramGb?: number;
		ramSpillThresholdPercent?: number;
		showDryRun?: boolean;
	};
	deletion?: {
		retentionDays?: number;
	};
	console?: Partial<Omit<ConsoleSettings, "sources">> & {
		sources?: Partial<ConsoleSettings["sources"]>;
	};
};

export function seedSettings(): Omit<AppSettingsDocument, "_id"> {
	const providers = {} as AppSettingsDocument["providers"];
	for (const id of cloudProviderIds) {
		providers[id] = { apiKey: null, model: "" };
	}
	return {
		name: settingsDocumentName,
		updated: new Date().toISOString(),
		appearance: { colorMode: "auto" },
		language: "en",
		evaluation: {
			provider: "grok_api",
			batchSize: 5,
			timeoutSeconds: 600,
			maxTokens: 8192,
		},
		providers,
		lmStudio: {
			baseUrl: "http://localhost:1234",
			apiToken: null,
			evaluationModel: "",
			summaryModel: "",
		},
		benchmark: {
			chatTimeoutSeconds: 900,
			defaultContextLength: 16384,
			installedRamGb: seededRamGb(),
			installedVramGb: 16,
			ramSpillThresholdPercent: 25,
			showDryRun: false,
		},
		deletion: {
			retentionDays: 365,
		},
		console: {
			...defaultConsoleSettings,
			sources: { ...defaultConsoleSettings.sources },
		},
		defaultSystemPrompt: "",
	};
}

export function parseStoredSettings(value: unknown): AppSettingsDocument {
	if (!isRecord(value)) {
		throw new SettingsError("The settings document is invalid.", 500);
	}
	const seed = seedSettings();
	const _id = typeof value._id === "string" ? value._id : "";
	if (!_id) {
		throw new SettingsError("The settings document is invalid.", 500);
	}
	const evaluation = isRecord(value.evaluation) ? value.evaluation : {};
	const appearance = isRecord(value.appearance) ? value.appearance : {};
	const lmStudio = isRecord(value.lmStudio) ? value.lmStudio : {};
	const benchmark = isRecord(value.benchmark) ? value.benchmark : {};
	const deletion = isRecord(value.deletion) ? value.deletion : {};
	const storedProviders = isRecord(value.providers) ? value.providers : {};
	const providers = {} as AppSettingsDocument["providers"];
	for (const id of cloudProviderIds) {
		const item = isRecord(storedProviders[id]) ? storedProviders[id] : {};
		providers[id] = {
			apiKey: cipherOrNull(item.apiKey),
			model: cleanModel(item.model, seed.providers[id].model),
		};
	}
	const provider = evaluationProviderIds.includes(
		evaluation.provider as EvaluationProviderId,
	)
		? (evaluation.provider as EvaluationProviderId)
		: seed.evaluation.provider;
	const colorMode = colorModes.includes(appearance.colorMode as ColorMode)
		? (appearance.colorMode as ColorMode)
		: seed.appearance.colorMode;
	return {
		_id,
		name: settingsDocumentName,
		updated:
			typeof value.updated === "string" && value.updated
				? value.updated
				: seed.updated,
		appearance: { colorMode },
		language: "en",
		evaluation: {
			provider,
			batchSize: rangeOr(
				evaluation.batchSize,
				seed.evaluation.batchSize,
				settingsNumberLimits.batchSize.min,
				settingsNumberLimits.batchSize.max,
				true,
			),
			timeoutSeconds: rangeOr(
				evaluation.timeoutSeconds,
				seed.evaluation.timeoutSeconds,
				settingsNumberLimits.timeoutSeconds.min,
				settingsNumberLimits.timeoutSeconds.max,
				true,
			),
			maxTokens: rangeOr(
				evaluation.maxTokens,
				seed.evaluation.maxTokens,
				settingsNumberLimits.maxTokens.min,
				settingsNumberLimits.maxTokens.max,
				true,
			),
		},
		providers,
		lmStudio: {
			baseUrl: httpUrl(lmStudio.baseUrl, seed.lmStudio.baseUrl),
			apiToken: cipherOrNull(lmStudio.apiToken),
			evaluationModel: cleanModel(lmStudio.evaluationModel, ""),
			summaryModel: cleanModel(lmStudio.summaryModel, ""),
		},
		benchmark: {
			chatTimeoutSeconds: rangeOr(
				benchmark.chatTimeoutSeconds,
				seed.benchmark.chatTimeoutSeconds,
				settingsNumberLimits.chatTimeoutSeconds.min,
				settingsNumberLimits.chatTimeoutSeconds.max,
				true,
			),
			showDryRun: boolOr(benchmark.showDryRun, false),
			defaultContextLength: positiveInt(
				benchmark.defaultContextLength,
				seed.benchmark.defaultContextLength,
			),
			installedRamGb: positiveNumber(
				benchmark.installedRamGb,
				seed.benchmark.installedRamGb,
			),
			installedVramGb: positiveNumber(
				benchmark.installedVramGb,
				seed.benchmark.installedVramGb,
			),
			ramSpillThresholdPercent: percentOr(
				benchmark.ramSpillThresholdPercent,
				seed.benchmark.ramSpillThresholdPercent,
			),
		},
		deletion: {
			retentionDays: nonNegativeInt(
				deletion.retentionDays,
				seed.deletion.retentionDays,
			),
		},
		console: readConsole(value.console, seed.console),
		defaultSystemPrompt: storedPrompt(value.defaultSystemPrompt),
	};
}

export function parseSettingsPatch(value: unknown): SettingsPatch {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidBody);
	}
	const patch: SettingsPatch = {};
	if ("appearance" in value) {
		if (!isRecord(value.appearance)) {
			throw new SettingsError(messages.settings.invalidColorMode);
		}
		const colorMode = value.appearance.colorMode;
		if (!colorModes.includes(colorMode as ColorMode)) {
			throw new SettingsError(messages.settings.invalidColorMode);
		}
		patch.appearance = { colorMode: colorMode as ColorMode };
	}
	if ("language" in value) {
		if (value.language !== "en") {
			throw new SettingsError(messages.settings.invalidLanguage);
		}
		patch.language = "en";
	}
	if ("evaluation" in value) {
		patch.evaluation = parseEvaluationPatch(value.evaluation);
	}
	if ("providers" in value) {
		patch.providers = parseProvidersPatch(value.providers);
	}
	if ("lmStudio" in value) {
		patch.lmStudio = parseLmStudioPatch(value.lmStudio);
	}
	if ("benchmark" in value) {
		patch.benchmark = parseBenchmarkPatch(value.benchmark);
	}
	if ("deletion" in value) {
		patch.deletion = parseDeletionPatch(value.deletion);
	}
	if ("console" in value) {
		patch.console = parseConsolePatch(value.console);
	}
	return patch;
}

export function applyPatch(
	document: AppSettingsDocument,
	patch: SettingsPatch,
	secrets: {
		providers: Partial<Record<CloudProviderId, SecretCipher | null>>;
		lmStudioToken?: SecretCipher | null;
	},
): AppSettingsDocument {
	const next: AppSettingsDocument = {
		...document,
		appearance: patch.appearance
			? { colorMode: patch.appearance.colorMode }
			: document.appearance,
		language: "en",
		evaluation: {
			...document.evaluation,
			...defined(patch.evaluation),
		},
		providers: { ...document.providers },
		lmStudio: { ...document.lmStudio },
		benchmark: {
			...document.benchmark,
			...defined(patch.benchmark),
		},
		deletion: {
			retentionDays:
				patch.deletion?.retentionDays ?? document.deletion.retentionDays,
		},
		console: patch.console
			? {
					...document.console,
					...defined(patch.console),
					sources: {
						...document.console.sources,
						...defined(patch.console.sources),
					},
				}
			: document.console,
		updated: new Date().toISOString(),
	};
	if (patch.providers) {
		for (const id of cloudProviderIds) {
			const change = patch.providers[id];
			if (!change) {
				continue;
			}
			const current = next.providers[id];
			next.providers[id] = {
				model: change.model ?? current.model,
				apiKey:
					id in secrets.providers
						? (secrets.providers[id] ?? null)
						: current.apiKey,
			};
		}
	}
	if (patch.lmStudio) {
		if (patch.lmStudio.baseUrl !== undefined) {
			next.lmStudio.baseUrl = patch.lmStudio.baseUrl;
		}
		if (patch.lmStudio.evaluationModel !== undefined) {
			next.lmStudio.evaluationModel = patch.lmStudio.evaluationModel;
		}
		if (patch.lmStudio.summaryModel !== undefined) {
			next.lmStudio.summaryModel = patch.lmStudio.summaryModel;
		}
		if (secrets.lmStudioToken !== undefined) {
			next.lmStudio.apiToken = secrets.lmStudioToken;
		}
	}
	return next;
}

function parseEvaluationPatch(value: unknown): SettingsPatch["evaluation"] {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidBody);
	}
	const patch: NonNullable<SettingsPatch["evaluation"]> = {};
	if ("provider" in value) {
		if (
			!evaluationProviderIds.includes(value.provider as EvaluationProviderId)
		) {
			throw new SettingsError(messages.settings.invalidProvider);
		}
		patch.provider = value.provider as EvaluationProviderId;
	}
	if ("batchSize" in value) {
		patch.batchSize = requireRange(
			"Batch size",
			value.batchSize,
			settingsNumberLimits.batchSize.min,
			settingsNumberLimits.batchSize.max,
			true,
		);
	}
	if ("timeoutSeconds" in value) {
		patch.timeoutSeconds = requireRange(
			"Timeout",
			value.timeoutSeconds,
			settingsNumberLimits.timeoutSeconds.min,
			settingsNumberLimits.timeoutSeconds.max,
			true,
		);
	}
	if ("maxTokens" in value) {
		patch.maxTokens = requireRange(
			"Max tokens",
			value.maxTokens,
			settingsNumberLimits.maxTokens.min,
			settingsNumberLimits.maxTokens.max,
			true,
		);
	}
	return patch;
}

function parseProvidersPatch(value: unknown): SettingsPatch["providers"] {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidBody);
	}
	const patch: NonNullable<SettingsPatch["providers"]> = {};
	for (const key of Object.keys(value)) {
		if (!cloudProviderIds.includes(key as CloudProviderId)) {
			throw new SettingsError(messages.settings.invalidProvider);
		}
		const id = key as CloudProviderId;
		const item = value[id];
		if (!isRecord(item)) {
			throw new SettingsError(messages.settings.invalidBody);
		}
		const change: NonNullable<SettingsPatch["providers"]>[CloudProviderId] = {
			secret: secretChange(item.apiKey, item.clearApiKey),
		};
		if ("model" in item) {
			change.model = requireModel(item.model);
		}
		patch[id] = change;
	}
	return patch;
}

function parseLmStudioPatch(value: unknown): SettingsPatch["lmStudio"] {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidBody);
	}
	const patch: NonNullable<SettingsPatch["lmStudio"]> = {
		token: secretChange(value.apiToken, value.clearApiToken),
	};
	if ("baseUrl" in value) {
		if (typeof value.baseUrl !== "string" || !isHttpUrl(value.baseUrl.trim())) {
			throw new SettingsError(messages.settings.invalidLmStudioUrl);
		}
		patch.baseUrl = stripTrailingSlashes(value.baseUrl.trim());
	}
	if ("evaluationModel" in value) {
		patch.evaluationModel = requireModel(value.evaluationModel);
	}
	if ("summaryModel" in value) {
		patch.summaryModel = requireModel(value.summaryModel);
	}
	return patch;
}

function parseDeletionPatch(value: unknown): SettingsPatch["deletion"] {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidBody);
	}
	const patch: NonNullable<SettingsPatch["deletion"]> = {};
	if ("retentionDays" in value) {
		patch.retentionDays = requireNonNegativeInt(
			"Retention",
			value.retentionDays,
		);
	}
	return patch;
}

function parseBenchmarkPatch(value: unknown): SettingsPatch["benchmark"] {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidBody);
	}
	const patch: NonNullable<SettingsPatch["benchmark"]> = {};
	if ("chatTimeoutSeconds" in value) {
		patch.chatTimeoutSeconds = requireRange(
			"Chat timeout",
			value.chatTimeoutSeconds,
			settingsNumberLimits.chatTimeoutSeconds.min,
			settingsNumberLimits.chatTimeoutSeconds.max,
			true,
		);
	}
	if ("showDryRun" in value) {
		if (typeof value.showDryRun !== "boolean") {
			throw new SettingsError(messages.settings.invalidBody);
		}
		patch.showDryRun = value.showDryRun;
	}
	if ("defaultContextLength" in value) {
		patch.defaultContextLength = requirePositiveInt(
			"Default context length",
			value.defaultContextLength,
		);
	}
	if ("installedRamGb" in value) {
		patch.installedRamGb = requirePositive(
			"Installed RAM",
			value.installedRamGb,
		);
	}
	if ("installedVramGb" in value) {
		patch.installedVramGb = requirePositive(
			"Installed VRAM",
			value.installedVramGb,
		);
	}
	if ("ramSpillThresholdPercent" in value) {
		patch.ramSpillThresholdPercent = requirePercent(
			value.ramSpillThresholdPercent,
		);
	}
	return patch;
}

function secretChange(value: unknown, clearFlag: unknown): SecretChange {
	if (clearFlag === true) {
		return { action: "clear" };
	}
	if (value === undefined || value === null || value === "") {
		return { action: "keep" };
	}
	if (typeof value !== "string") {
		throw new SettingsError(messages.settings.invalidKey);
	}
	const trimmed = value.trim();
	if (!trimmed || trimmed.length > 500) {
		throw new SettingsError(messages.settings.invalidKey);
	}
	return { action: "set", value: trimmed };
}

function requireModel(value: unknown): string {
	if (typeof value !== "string") {
		throw new SettingsError(messages.settings.invalidModel);
	}
	const trimmed = value.trim();
	if (trimmed.length > 200) {
		throw new SettingsError(messages.settings.invalidModel);
	}
	return trimmed;
}

function requirePositive(name: string, value: unknown): number {
	if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
		throw new SettingsError(messages.settings.expectedPositive(name));
	}
	return value;
}

function requirePositiveInt(name: string, value: unknown): number {
	if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
		throw new SettingsError(messages.settings.expectedPositiveInt(name));
	}
	return value;
}

function requireNonNegativeInt(name: string, value: unknown): number {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		throw new SettingsError(messages.settings.expectedNonNegativeInt(name));
	}
	return value;
}

function requirePercent(value: unknown): number {
	if (
		typeof value !== "number" ||
		!Number.isFinite(value) ||
		value <= 0 ||
		value > 100
	) {
		throw new SettingsError(
			messages.settings.expectedPercent("RAM spill threshold"),
		);
	}
	return value;
}

function parseConsolePatch(value: unknown): SettingsPatch["console"] {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidConsole);
	}
	const patch: NonNullable<SettingsPatch["console"]> = {};
	if ("theme" in value) {
		if (!consoleThemes.includes(value.theme as ConsoleTheme)) {
			throw new SettingsError(messages.settings.invalidConsole);
		}
		patch.theme = value.theme as ConsoleTheme;
	}
	if ("heightPx" in value) {
		patch.heightPx = requireRange(
			"Console height",
			value.heightPx,
			consoleHeightLimits.min,
			consoleHeightLimits.max,
			true,
		);
	}
	if ("keepLast" in value) {
		patch.keepLast = requireRange("Kept lines", value.keepLast, 1, 200, true);
	}
	if ("maxLength" in value) {
		patch.maxLength = requireRange(
			"Line length",
			value.maxLength,
			40,
			4000,
			true,
		);
	}
	if ("titleLength" in value) {
		patch.titleLength = requireRange(
			"Title length",
			value.titleLength,
			16,
			240,
			true,
		);
	}
	if ("fontSize" in value) {
		patch.fontSize = requireRange("Font size", value.fontSize, 10, 18, false);
	}
	if ("showTimestamps" in value) {
		patch.showTimestamps = requireBoolean(value.showTimestamps);
	}
	if ("autoScroll" in value) {
		patch.autoScroll = requireBoolean(value.autoScroll);
	}
	if ("showErrors" in value) {
		patch.showErrors = requireBoolean(value.showErrors);
	}
	if ("showStacks" in value) {
		patch.showStacks = requireBoolean(value.showStacks);
	}
	if ("filter" in value) {
		if (!consoleFilters.includes(value.filter as ConsoleFilterSetting)) {
			throw new SettingsError(messages.settings.invalidConsole);
		}
		patch.filter = value.filter as ConsoleFilterSetting;
	}
	if ("progressHoldSeconds" in value) {
		patch.progressHoldSeconds = requireRange(
			"Progress detail",
			value.progressHoldSeconds,
			30,
			3600,
			true,
		);
	}
	if ("messenger" in value) {
		patch.messenger = requireBoolean(value.messenger);
	}
	if ("healthSeconds" in value) {
		patch.healthSeconds = requireRange(
			"Health",
			value.healthSeconds,
			consoleTimerLimits.healthSeconds.min,
			consoleTimerLimits.healthSeconds.max,
			true,
		);
	}
	if ("notificationSeconds" in value) {
		patch.notificationSeconds = requireRange(
			"Notifications",
			value.notificationSeconds,
			consoleTimerLimits.notificationSeconds.min,
			consoleTimerLimits.notificationSeconds.max,
			true,
		);
	}
	if ("jobCheckSeconds" in value) {
		patch.jobCheckSeconds = requireRange(
			"Job check",
			value.jobCheckSeconds,
			consoleTimerLimits.jobCheckSeconds.min,
			consoleTimerLimits.jobCheckSeconds.max,
			true,
		);
	}
	if ("jobWaitMs" in value) {
		patch.jobWaitMs = requireRange(
			"Job wait",
			value.jobWaitMs,
			consoleTimerLimits.jobWaitMs.min,
			consoleTimerLimits.jobWaitMs.max,
			true,
		);
	}
	if ("logCheckMs" in value) {
		patch.logCheckMs = requireRange(
			"Log check",
			value.logCheckMs,
			consoleTimerLimits.logCheckMs.min,
			consoleTimerLimits.logCheckMs.max,
			true,
		);
	}
	if ("sources" in value) {
		patch.sources = parseSources(value.sources);
	}
	return patch;
}

function parseSources(value: unknown): Partial<ConsoleSettings["sources"]> {
	if (!isRecord(value)) {
		throw new SettingsError(messages.settings.invalidConsole);
	}
	const sources: Partial<ConsoleSettings["sources"]> = {};
	if ("frontend" in value) {
		sources.frontend = requireBoolean(value.frontend);
	}
	if ("backend" in value) {
		sources.backend = requireBoolean(value.backend);
	}
	if ("process" in value) {
		sources.process = requireBoolean(value.process);
	}
	return sources;
}

function readConsole(value: unknown, seed: ConsoleSettings): ConsoleSettings {
	const record = isRecord(value) ? value : {};
	const sources = isRecord(record.sources) ? record.sources : {};
	return {
		theme: consoleThemes.includes(record.theme as ConsoleTheme)
			? (record.theme as ConsoleTheme)
			: seed.theme,
		heightPx: rangeOr(
			record.heightPx,
			seed.heightPx,
			consoleHeightLimits.min,
			consoleHeightLimits.max,
			true,
		),
		keepLast: rangeOr(record.keepLast, seed.keepLast, 1, 200, true),
		maxLength: rangeOr(record.maxLength, seed.maxLength, 40, 4000, true),
		titleLength: rangeOr(record.titleLength, seed.titleLength, 16, 240, true),
		showTimestamps: boolOr(record.showTimestamps, seed.showTimestamps),
		fontSize: rangeOr(record.fontSize, seed.fontSize, 10, 18, false),
		autoScroll: boolOr(record.autoScroll, seed.autoScroll),
		showErrors: boolOr(record.showErrors, seed.showErrors),
		showStacks: boolOr(record.showStacks, seed.showStacks),
		filter: consoleFilters.includes(record.filter as ConsoleFilterSetting)
			? (record.filter as ConsoleFilterSetting)
			: seed.filter,
		progressHoldSeconds: rangeOr(
			record.progressHoldSeconds,
			seed.progressHoldSeconds,
			30,
			3600,
			true,
		),
		messenger: boolOr(record.messenger, seed.messenger),
		healthSeconds: rangeOr(
			record.healthSeconds,
			seed.healthSeconds,
			consoleTimerLimits.healthSeconds.min,
			consoleTimerLimits.healthSeconds.max,
			true,
		),
		notificationSeconds: rangeOr(
			record.notificationSeconds,
			seed.notificationSeconds,
			consoleTimerLimits.notificationSeconds.min,
			consoleTimerLimits.notificationSeconds.max,
			true,
		),
		jobCheckSeconds: rangeOr(
			record.jobCheckSeconds,
			seed.jobCheckSeconds,
			consoleTimerLimits.jobCheckSeconds.min,
			consoleTimerLimits.jobCheckSeconds.max,
			true,
		),
		jobWaitMs: rangeOr(
			record.jobWaitMs,
			seed.jobWaitMs,
			consoleTimerLimits.jobWaitMs.min,
			consoleTimerLimits.jobWaitMs.max,
			true,
		),
		logCheckMs: rangeOr(
			record.logCheckMs,
			seed.logCheckMs,
			consoleTimerLimits.logCheckMs.min,
			consoleTimerLimits.logCheckMs.max,
			true,
		),
		sources: {
			frontend: boolOr(sources.frontend, seed.sources.frontend),
			backend: boolOr(sources.backend, seed.sources.backend),
			process: boolOr(sources.process, seed.sources.process),
		},
	};
}

function requireBoolean(value: unknown): boolean {
	if (typeof value !== "boolean") {
		throw new SettingsError(messages.settings.invalidConsole);
	}
	return value;
}

function requireRange(
	name: string,
	value: unknown,
	min: number,
	max: number,
	whole: boolean,
): number {
	if (
		typeof value !== "number" ||
		!Number.isFinite(value) ||
		value < min ||
		value > max ||
		(whole && !Number.isInteger(value))
	) {
		throw new SettingsError(messages.settings.expectedRange(name, min, max));
	}
	return value;
}

function rangeOr(
	value: unknown,
	fallback: number,
	min: number,
	max: number,
	whole: boolean,
): number {
	if (
		typeof value !== "number" ||
		!Number.isFinite(value) ||
		value < min ||
		value > max ||
		(whole && !Number.isInteger(value))
	) {
		return fallback;
	}
	return value;
}

function boolOr(value: unknown, fallback: boolean): boolean {
	return typeof value === "boolean" ? value : fallback;
}

function defined<T extends object>(value: T | undefined): Partial<T> {
	if (!value) {
		return {};
	}
	const next: Partial<T> = {};
	for (const key of Object.keys(value) as (keyof T)[]) {
		if (value[key] !== undefined) {
			next[key] = value[key];
		}
	}
	return next;
}

function seededRamGb(): number {
	const bytes = os.totalmem();
	if (!Number.isFinite(bytes) || bytes <= 0) {
		return 32;
	}
	const rounded = Math.round(bytes / 1024 ** 3);
	return rounded > 0 ? rounded : 32;
}

function cipherOrNull(value: unknown): SecretCipher | null {
	return isSecretCipher(value) ? value : null;
}

function cleanModel(value: unknown, fallback: string): string {
	if (typeof value !== "string") {
		return fallback;
	}
	const trimmed = value.trim();
	return trimmed.length > 200 ? fallback : trimmed;
}

function positiveInt(value: unknown, fallback: number): number {
	return typeof value === "number" && Number.isInteger(value) && value > 0
		? value
		: fallback;
}

function nonNegativeInt(value: unknown, fallback: number): number {
	return typeof value === "number" && Number.isInteger(value) && value >= 0
		? value
		: fallback;
}

function positiveNumber(value: unknown, fallback: number): number {
	return typeof value === "number" && Number.isFinite(value) && value > 0
		? value
		: fallback;
}

function percentOr(value: unknown, fallback: number): number {
	return typeof value === "number" &&
		Number.isFinite(value) &&
		value > 0 &&
		value <= 100
		? value
		: fallback;
}

function httpUrl(value: unknown, fallback: string): string {
	if (typeof value !== "string" || !isHttpUrl(value.trim())) {
		return fallback;
	}
	return stripTrailingSlashes(value.trim());
}

function storedPrompt(value: unknown): string {
	if (typeof value !== "string") {
		return "";
	}
	return value.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
