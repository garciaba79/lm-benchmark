import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ScenarioMode, scenarioModes } from "../../shared/types/scenario.js";
import { messages } from "./messages.js";

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = findRepoRoot(sourceDir);

export { ScenarioMode, scenarioModes };

const scenariosDir = path.join(repoRoot, "scenarios");
const resultsDir = path.join(repoRoot, "results");

export const config = {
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
	evalBatchPrompt:
		"Here is the current results JSON. Score the new transcripts. Return the full JSON object, including every model already in the JSON and every new model.",
	evalDryRun: false,
	apiPort: 8787,
	// The cleanup pass waits this long after the API is listening.
	maintenanceDelayMs: 5 * 60 * 1000,
};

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
	if (!config.runSummaryPrompt.trim()) {
		throw new Error(messages.config.expectedNonEmpty("runSummaryPrompt"));
	}
	if (!config.scenariosSummaryPrompt.trim()) {
		throw new Error(messages.config.expectedNonEmpty("scenariosSummaryPrompt"));
	}
	if (!config.evalBatchPrompt.trim()) {
		throw new Error(messages.config.expectedNonEmpty("evalBatchPrompt"));
	}
	requirePositiveInt("apiPort", config.apiPort);
	requirePositiveInt("maintenanceDelayMs", config.maintenanceDelayMs);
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
