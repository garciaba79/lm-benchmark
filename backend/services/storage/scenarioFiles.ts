import {
	existsSync,
	readdirSync,
	readFileSync,
	statSync,
	unlinkSync,
} from "node:fs";
import path from "node:path";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { safeFilename } from "../scenarios/names.js";
import { errorText } from "../utils.js";
import { commitWrites, type PendingWrite, stageWrite } from "./atomicWrite.js";
import { pythonFileText } from "./pythonText.js";

export type ScenarioStorage = {
	scenariosDirectoryExists(): Promise<boolean>;
	scenarioIds(): Promise<string[]>;
	hasQuestionFile(scenarioId: string): Promise<boolean>;
	testJsonExists(scenarioId: string): Promise<boolean>;
	readTestJson(scenarioId: string): Promise<unknown>;
	readModelsJson(): Promise<unknown>;
	readScenariosJson(): Promise<unknown>;
	resultMtimeMs(scenarioId: string, modelKey: string): Promise<number | null>;
	saveScenarioList(json: string, markdown: string | null): Promise<void>;
};

const questionFile = /^question\d+\.md$/i;

export const fileScenarioStorage: ScenarioStorage = {
	async scenariosDirectoryExists() {
		return existsSync(config.paths.scenariosDir);
	},
	async scenarioIds() {
		const found: string[] = [];
		walk(config.paths.scenariosDir, "", found);
		found.sort((left, right) => {
			const a = left.toLowerCase();
			const b = right.toLowerCase();
			if (a < b) {
				return -1;
			}
			if (a > b) {
				return 1;
			}
			return 0;
		});
		return found;
	},
	async hasQuestionFile(scenarioId) {
		let names: string[];
		try {
			names = readdirSync(scenarioDir(scenarioId));
		} catch (error) {
			if (isMissing(error)) {
				return false;
			}
			throw error;
		}
		return names.some((name) => questionFile.test(name));
	},
	async testJsonExists(scenarioId) {
		return existsSync(testJsonPath(scenarioId));
	},
	async readTestJson(scenarioId) {
		return readJson(testJsonPath(scenarioId));
	},
	async readModelsJson() {
		return readJson(config.paths.modelsPath);
	},
	async readScenariosJson() {
		return readJson(config.paths.scenariosJson);
	},
	async resultMtimeMs(scenarioId, modelKey) {
		const filePath = path.join(
			scenarioResultDir(scenarioId),
			`${safeFilename(modelKey)}.md`,
		);
		if (!existsSync(filePath)) {
			return null;
		}
		return statSync(filePath).mtimeMs;
	},
	async saveScenarioList(json, markdown) {
		const pending: PendingWrite[] = [];
		try {
			pending.push(
				stageWrite(config.paths.scenariosJson, pythonFileText(json)),
			);
			if (markdown !== null) {
				pending.push(
					stageWrite(config.paths.scenariosMd, pythonFileText(markdown)),
				);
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
	},
};

function walk(dir: string, prefix: string, found: string[]): void {
	const entries = readdirSync(dir, { withFileTypes: true });
	for (const entry of entries) {
		if (!entry.isDirectory()) {
			continue;
		}
		const id = prefix ? `${prefix}/${entry.name}` : entry.name;
		const full = path.join(dir, entry.name);
		if (existsSync(path.join(full, config.testJson))) {
			found.push(id);
		}
		walk(full, id, found);
	}
}

function scenarioDir(scenarioId: string): string {
	return path.join(config.paths.scenariosDir, ...idParts(scenarioId));
}

function scenarioResultDir(scenarioId: string): string {
	return path.join(config.paths.resultsDir, ...idParts(scenarioId));
}

function testJsonPath(scenarioId: string): string {
	return path.join(scenarioDir(scenarioId), config.testJson);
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

function readJson(filePath: string): unknown {
	if (!existsSync(filePath)) {
		return null;
	}
	try {
		return JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		throw new Error(messages.files.failedToLoad(filePath, errorText(error)));
	}
}

function isMissing(error: unknown): boolean {
	return (
		!!error &&
		typeof error === "object" &&
		"code" in error &&
		error.code === "ENOENT"
	);
}
