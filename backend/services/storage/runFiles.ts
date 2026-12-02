import { existsSync, readdirSync, readFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { isRecord } from "../benchmark/records.js";
import type {
	ScenarioInputs,
	ScenarioStatsFile,
	UnitFile,
} from "../benchmark/types.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { safeFilename } from "../scenarios/names.js";
import { errorText } from "../utils.js";
import { commitWrites, type PendingWrite, stageWrite } from "./atomicWrite.js";
import { pythonFileText } from "./pythonText.js";

export type RunStorage = {
	loadActiveModels(): Promise<unknown>;
	loadScenarios(): Promise<unknown>;
	loadInputs(scenarioId: string): Promise<ScenarioInputs>;
	resultExists(scenarioId: string, modelKey: string): Promise<boolean>;
	readCurrentResult(scenarioId: string, modelKey: string): Promise<unknown>;
	readHistoricModels(scenarioId: string): Promise<unknown>;
	readStats(scenarioId: string): Promise<unknown>;
	readTestMarkdown(scenarioId: string): Promise<string | null>;
	resultsMarkdownExists(scenarioId: string): Promise<boolean>;
	saveFiles(scenarioId: string, files: readonly UnitFile[]): Promise<void>;
	saveHistoricModels(scenarioId: string, json: string): Promise<void>;
	saveHardware(json: string): Promise<void>;
	readRootStats(): Promise<unknown>;
	saveRootStats(json: string, markdown: string): Promise<void>;
	listScenarioStats(): Promise<ScenarioStatsFile[]>;
};

export const fileRunStorage: RunStorage = {
	async loadActiveModels() {
		return readRequired(config.paths.modelsPath);
	},
	async loadScenarios() {
		return readRequired(config.paths.scenariosJson);
	},
	async loadInputs(scenarioId) {
		const dir = scenarioDir(scenarioId);
		return {
			questions: loadQuestions(dir),
			testInfo: readOptional(path.join(dir, config.testJson)),
			inference: readNearestJson(scenarioId, "inference.json"),
			systemText: readNearestText(scenarioId, "system.md"),
		};
	},
	async resultExists(scenarioId, modelKey) {
		return existsSync(
			scenarioResultPath(scenarioId, `${safeFilename(modelKey)}.md`),
		);
	},
	async readCurrentResult(scenarioId, modelKey) {
		return readOptional(
			scenarioResultPath(scenarioId, `${safeFilename(modelKey)}.json`),
		);
	},
	async readHistoricModels(scenarioId) {
		return readOptional(scenarioResultPath(scenarioId, "models.json"));
	},
	async readStats(scenarioId) {
		return readOptional(scenarioResultPath(scenarioId, "stats.json"));
	},
	async readTestMarkdown(scenarioId) {
		return readOptionalText(scenarioResultPath(scenarioId, "test.md"));
	},
	async resultsMarkdownExists(scenarioId) {
		return existsSync(scenarioResultPath(scenarioId, "results.md"));
	},
	async saveFiles(scenarioId, files) {
		const dir = resultDir(scenarioId);
		saveTexts(
			files.map((file) => ({
				filePath: path.join(dir, leafName(file.name)),
				content: file.content,
			})),
		);
	},
	async saveHistoricModels(scenarioId, json) {
		saveTexts([
			{
				filePath: scenarioResultPath(scenarioId, "models.json"),
				content: json,
			},
		]);
	},
	async saveHardware(json) {
		saveTexts([{ filePath: config.paths.hardwarePath, content: json }]);
	},
	async readRootStats() {
		return readOptional(config.paths.rootStatsJson);
	},
	async saveRootStats(json, markdown) {
		saveTexts([
			{ filePath: config.paths.rootStatsJson, content: json },
			{ filePath: config.paths.rootStatsMd, content: markdown },
		]);
	},
	async listScenarioStats() {
		return readScenarioStats();
	},
};

function scenarioResultPath(scenarioId: string, name: string): string {
	return path.join(resultDir(scenarioId), leafName(name));
}

function resultDir(scenarioId: string): string {
	return path.join(config.paths.resultsDir, ...idParts(scenarioId));
}

function scenarioDir(scenarioId: string): string {
	return path.join(config.paths.scenariosDir, ...idParts(scenarioId));
}

function idParts(scenarioId: string): string[] {
	const normalized = scenarioId.replaceAll("\\", "/").trim();
	const parts = normalized.split("/");
	const invalid =
		!normalized ||
		normalized.startsWith("/") ||
		normalized.includes("\0") ||
		parts.some((part) => !part || part === "." || part === "..");
	if (invalid) {
		throw new Error(messages.helper.invalidScenario(scenarioId));
	}
	return parts;
}

function leafName(name: string): string {
	const invalid =
		!name ||
		name === "." ||
		name === ".." ||
		name.includes("/") ||
		name.includes("\\") ||
		name.includes("\0");
	if (invalid) {
		throw new Error(messages.files.failedToLoad(name, "invalid file name"));
	}
	return name;
}

function loadQuestions(dir: string): string[] {
	const questions: string[] = [];
	for (let index = 1; ; index += 1) {
		const filePath = questionPath(dir, index);
		if (!filePath) {
			break;
		}
		questions.push(readFileSync(filePath, "utf8").trim());
	}
	return questions;
}

function questionPath(dir: string, index: number): string | null {
	const lower = path.join(dir, `question${index}.md`);
	if (existsSync(lower)) {
		return lower;
	}
	const upper = path.join(dir, `Question${index}.md`);
	if (existsSync(upper)) {
		return upper;
	}
	return null;
}

function readNearestJson(scenarioId: string, filename: string): unknown {
	const filePath = nearestFile(scenarioId, filename);
	if (!filePath) {
		return null;
	}
	return readOptional(filePath);
}

function readNearestText(scenarioId: string, filename: string): string | null {
	const filePath = nearestFile(scenarioId, filename);
	if (!filePath) {
		return null;
	}
	return readFileSync(filePath, "utf8");
}

function nearestFile(scenarioId: string, filename: string): string | null {
	const parts = idParts(scenarioId);
	for (let length = parts.length; length >= 0; length -= 1) {
		const filePath = path.join(
			config.paths.scenariosDir,
			...parts.slice(0, length),
			filename,
		);
		if (existsSync(filePath)) {
			return filePath;
		}
	}
	return null;
}

function readScenarioStats(): ScenarioStatsFile[] {
	if (!existsSync(config.paths.resultsDir)) {
		return [];
	}
	const files: string[] = [];
	walkStats(config.paths.resultsDir, files);
	files.sort();
	const stats: ScenarioStatsFile[] = [];
	for (const filePath of files) {
		const data = readOptional(filePath);
		if (!isRecord(data)) {
			continue;
		}
		const relative = path
			.relative(config.paths.resultsDir, path.dirname(filePath))
			.split(path.sep)
			.join("/");
		const scenario =
			typeof data.scenario === "string" && data.scenario
				? data.scenario
				: relative;
		stats.push({ scenario, stats: data });
	}
	return stats;
}

function walkStats(dir: string, found: string[]): void {
	let entries: {
		name: string;
		isDirectory: () => boolean;
		isFile: () => boolean;
	}[];
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			walkStats(full, found);
			continue;
		}
		if (
			entry.isFile() &&
			entry.name === "stats.json" &&
			path.resolve(dir) !== path.resolve(config.paths.resultsDir)
		) {
			found.push(full);
		}
	}
}

function readRequired(filePath: string): unknown {
	if (!existsSync(filePath)) {
		throw new Error(messages.files.missing(filePath));
	}
	try {
		return JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		throw new Error(messages.files.failedToLoad(filePath, errorText(error)));
	}
}

function readOptional(filePath: string): unknown {
	if (!existsSync(filePath)) {
		return null;
	}
	try {
		return JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		throw new Error(messages.files.failedToLoad(filePath, errorText(error)));
	}
}

function readOptionalText(filePath: string): string | null {
	if (!existsSync(filePath)) {
		return null;
	}
	return readFileSync(filePath, "utf8");
}

function saveTexts(files: { filePath: string; content: string }[]): void {
	const pending: PendingWrite[] = [];
	try {
		for (const file of files) {
			pending.push(stageWrite(file.filePath, pythonFileText(file.content)));
		}
		commitWrites(pending);
	} catch (error) {
		for (const item of pending) {
			if (existsSync(item.temporary)) {
				unlinkSync(item.temporary);
			}
		}
		throw error;
	}
}
