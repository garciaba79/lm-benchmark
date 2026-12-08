import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ScenarioMode, scenarioModes } from "../../shared/types/scenario.js";
import type { ApiKeyName } from "./apiKeys.js";
import { messages } from "./messages.js";

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = findRepoRoot(sourceDir);

export { ScenarioMode, scenarioModes };

export const evalBackendNames = [
	"grok_api",
	"openai",
	"gemini",
	"anthropic",
] as const;
export type EvalBackendName = (typeof evalBackendNames)[number];
export type EvalBackendKind = "openai" | "anthropic";

export type EvalBackend = {
	label: string;
	keyEnv: ApiKeyName;
	baseUrl: string | null;
	kind: EvalBackendKind;
};

const scenariosDir = path.join(repoRoot, "scenarios");
const resultsDir = path.join(repoRoot, "results");

export const config = {
	helperModel: "lfm2.5-1.2b-instruct",
	runSummaryPrompt:
		"Write a short simple summary of these test results. Mention overall speed and any notable differences.",
	scenariosSummaryPrompt:
		"Provide a simple summary for the test scenarios. Mention how many tests are complete, partial, or not started.",
	paths: {
		repoRoot,
		scenariosDir,
		resultsDir,
		archiveDir: path.join(repoRoot, "archive"),
		modelsPath: path.join(scenariosDir, "models.json"),
		scenariosJson: path.join(scenariosDir, "scenarios.json"),
		scenariosMd: path.join(scenariosDir, "scenarios.md"),
		scenariosInfoJson: path.join(scenariosDir, "info.json"),
		scenariosInfoMd: path.join(scenariosDir, "info.md"),
		rootStatsJson: path.join(resultsDir, "stats.json"),
		rootStatsMd: path.join(resultsDir, "stats.md"),
		inferencePath: path.join(scenariosDir, "inference.json"),
		systemPromptPath: path.join(scenariosDir, "system.md"),
		hardwarePath: path.join(repoRoot, "meta", "hardware.json"),
		envPath: path.join(repoRoot, ".env"),
		envTestPath: path.join(repoRoot, ".env.test"),
		instructionsPath: path.join(repoRoot, "documentation", "instructions.md"),
	},
	testJson: "test.json",
	dryRun: false,
	forceMode: null as ScenarioMode | null,
	useCustomInfer: true,
	chatTimeoutSeconds: 900,
	defaultContextLength: 16384,
	installedRamGb: 32,
	installedVramGb: 16,
	ramSpillThresholdPercent: 25,
	archive: true,
	clean: true,
	results: true,
	stats: true,
	defaultMode: ScenarioMode.Update,
	requireTestJson: true,
	requireAtLeastOneQuestion: true,
	reverseParams: false,
	reverseName: false,
	reverseSize: false,
	evalBackend: "grok_api" as EvalBackendName,
	evalBatchSize: 5,
	evalBatchPrompt:
		"Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.",
	evalModel: "grok-4.3",
	evalDryRun: false,
	evalTimeoutSeconds: 600,
	evalMaxTokens: 8192,
	apiPort: 8787,
	evalBackends: {
		grok_api: {
			label: "Grok API",
			keyEnv: "GROK_API_KEY",
			baseUrl: "https://api.x.ai/v1",
			kind: "openai",
		},
		openai: {
			label: "OpenAI",
			keyEnv: "OPENAI_API_KEY",
			baseUrl: "https://api.openai.com/v1",
			kind: "openai",
		},
		gemini: {
			label: "Gemini",
			keyEnv: "GEMINI_API_KEY",
			baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
			kind: "openai",
		},
		anthropic: {
			label: "Anthropic",
			keyEnv: "ANTHROPIC_API_KEY",
			baseUrl: null,
			kind: "anthropic",
		},
	} satisfies Record<EvalBackendName, EvalBackend>,
};

function requirePositive(name: string, value: number): void {
	if (!Number.isFinite(value) || value <= 0) {
		throw new Error(messages.config.expectedPositive(name));
	}
}

function requirePositiveInt(name: string, value: number): void {
	if (!Number.isInteger(value) || value <= 0) {
		throw new Error(messages.config.expectedPositiveInt(name));
	}
}

function requireMode(name: string, value: string): void {
	if (!scenarioModes.includes(value as ScenarioMode)) {
		throw new Error(messages.config.invalidMode(name, value));
	}
}

function findRepoRoot(startDir: string): string {
	let dir = path.resolve(startDir);
	while (true) {
		if (isRepoPackage(path.join(dir, "package.json"))) {
			return dir;
		}
		const parent = path.dirname(dir);
		if (parent === dir) {
			throw new Error(messages.config.repoRootMissing(startDir));
		}
		dir = parent;
	}
}

function isRepoPackage(pkgPath: string): boolean {
	if (!existsSync(pkgPath)) {
		return false;
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(pkgPath, "utf8"));
	} catch {
		return false;
	}
	if (!parsed || typeof parsed !== "object") {
		return false;
	}
	return "name" in parsed && parsed.name === "lm-benchmark";
}

function validateConfig(): void {
	requireMode("defaultMode", config.defaultMode);
	if (config.forceMode !== null) {
		requireMode("forceMode", config.forceMode);
	}
	if (!evalBackendNames.includes(config.evalBackend)) {
		throw new Error(messages.config.invalidBackend(config.evalBackend));
	}
	if (!config.evalModel.trim()) {
		throw new Error(messages.config.emptyEvalModel);
	}
	if (!config.runSummaryPrompt.trim()) {
		throw new Error(messages.config.expectedNonEmpty("runSummaryPrompt"));
	}
	if (!config.scenariosSummaryPrompt.trim()) {
		throw new Error(messages.config.expectedNonEmpty("scenariosSummaryPrompt"));
	}
	if (!config.evalBatchPrompt.trim()) {
		throw new Error(messages.config.expectedNonEmpty("evalBatchPrompt"));
	}
	requirePositive("chatTimeoutSeconds", config.chatTimeoutSeconds);
	requirePositiveInt("defaultContextLength", config.defaultContextLength);
	requirePositive("installedRamGb", config.installedRamGb);
	requirePositive("installedVramGb", config.installedVramGb);
	if (
		!Number.isFinite(config.ramSpillThresholdPercent) ||
		config.ramSpillThresholdPercent <= 0 ||
		config.ramSpillThresholdPercent > 100
	) {
		throw new Error(
			messages.config.expectedPercent("ramSpillThresholdPercent"),
		);
	}
	requirePositiveInt("evalBatchSize", config.evalBatchSize);
	requirePositive("evalTimeoutSeconds", config.evalTimeoutSeconds);
	requirePositiveInt("evalMaxTokens", config.evalMaxTokens);
	requirePositiveInt("apiPort", config.apiPort);
}

function freeze(value: object): void {
	for (const child of Object.values(value)) {
		if (child && typeof child === "object" && !Object.isFrozen(child)) {
			freeze(child);
		}
	}
	Object.freeze(value);
}

validateConfig();
freeze(config);
