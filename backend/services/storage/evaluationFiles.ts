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
import { errorText } from "../utils.js";
import { commitWrites, type PendingWrite, stageWrite } from "./atomicWrite.js";
import { pythonFileText } from "./pythonText.js";

export type ScenarioLocation = {
	id: string;
	directory: string;
};

export type EvaluationJsonInfo = {
	name: string;
	model: string;
	updated: number;
};

export type EvaluationFile = {
	name: string;
	content: string;
};

export type EvaluationStorage = {
	listScenarios(): Promise<ScenarioLocation[]>;
	findScenario(target: string): Promise<ScenarioLocation | null>;
	exists(directory: string, name: string): Promise<boolean>;
	readJson(
		directory: string,
		name: string,
		judge?: { model: string; provider: string },
	): Promise<unknown>;
	readText(directory: string, name: string): Promise<string | null>;
	readInstructions(): Promise<string>;
	listEvaluationJson(directory: string): Promise<EvaluationJsonInfo[]>;
	coveredKeys(
		directory: string,
		keys: readonly string[],
		judge: { model: string; provider: string },
	): Promise<string[]>;
	saveFiles(directory: string, files: readonly EvaluationFile[]): Promise<void>;
};

export const fileEvaluationStorage: EvaluationStorage = {
	async listScenarios() {
		return listScenarioDirs();
	},
	async findScenario(target) {
		return findScenarioDir(target);
	},
	async exists(directory, name) {
		return existsSync(leafPath(directory, name));
	},
	async readJson(directory, name) {
		return readOptionalJson(leafPath(directory, name));
	},
	async readText(directory, name) {
		return readOptionalText(leafPath(directory, name));
	},
	async readInstructions() {
		return readInstructionsText();
	},
	async listEvaluationJson(directory) {
		return listEvaluationFiles(directory);
	},
	async coveredKeys(directory, keys, _judge) {
		const stored = modelKeysIn(
			readOptionalJson(leafPath(directory, "results.json")),
		);
		return keys.filter((key) => stored.has(key));
	},
	async saveFiles(directory, files) {
		saveScenarioFiles(directory, files);
	},
};

function listScenarioDirs(): ScenarioLocation[] {
	const root = config.paths.resultsDir;
	if (!existsSync(root)) {
		return [];
	}
	const directories: string[] = [];
	walkScenarioDirs(root, directories);
	directories.sort((left, right) => compareText(left, right));
	return directories.map((directory) => ({
		id: relativeId(directory),
		directory,
	}));
}

function walkScenarioDirs(dir: string, found: string[]): void {
	let entries: { name: string; isDirectory: () => boolean }[];
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		if (!entry.isDirectory()) {
			continue;
		}
		const full = path.join(dir, entry.name);
		if (existsSync(path.join(full, "models.json"))) {
			found.push(full);
		}
		walkScenarioDirs(full, found);
	}
}

function findScenarioDir(target: string): ScenarioLocation | null {
	const resolved = path.resolve(config.paths.resultsDir, target);
	if (!isInsideResults(resolved) || !existsSync(resolved)) {
		return null;
	}
	try {
		if (!statSync(resolved).isDirectory()) {
			return null;
		}
	} catch {
		return null;
	}
	const id = relativeId(resolved);
	return { id: id || ".", directory: resolved };
}

function listEvaluationFiles(directory: string): EvaluationJsonInfo[] {
	assertInsideResults(directory);
	if (!existsSync(directory)) {
		return [];
	}
	let entries: { name: string; isFile: () => boolean }[];
	try {
		entries = readdirSync(directory, { withFileTypes: true });
	} catch {
		return [];
	}
	const found: EvaluationJsonInfo[] = [];
	for (const entry of entries) {
		if (!entry.isFile() || !isEvaluationJson(entry.name)) {
			continue;
		}
		const filePath = path.join(directory, entry.name);
		let updated = 0;
		try {
			updated = statSync(filePath).mtimeMs / 1000;
		} catch {
			continue;
		}
		found.push({
			name: entry.name,
			model: evaluationModelName(entry.name),
			updated,
		});
	}
	found.sort((left, right) => compareText(left.name, right.name));
	return found;
}

function saveScenarioFiles(
	directory: string,
	files: readonly EvaluationFile[],
): void {
	assertInsideResults(directory);
	const pending: PendingWrite[] = [];
	try {
		for (const file of files) {
			pending.push(
				stageWrite(
					leafPath(directory, file.name),
					pythonFileText(file.content),
				),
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
}

function readInstructionsText(): string {
	const filePath = config.paths.instructionsPath;
	if (!existsSync(filePath)) {
		return "";
	}
	return normalizeNewlines(readFileSync(filePath, "utf8"));
}

function modelKeysIn(value: unknown): Set<string> {
	const keys = new Set<string>();
	if (!isRecord(value) || !Array.isArray(value.models)) {
		return keys;
	}
	for (const model of value.models) {
		if (isRecord(model) && typeof model.key === "string" && model.key) {
			keys.add(model.key);
		}
	}
	return keys;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}

function readOptionalJson(filePath: string): unknown {
	if (!existsSync(filePath)) {
		return null;
	}
	try {
		return JSON.parse(readFileSync(filePath, "utf8")) as unknown;
	} catch (error) {
		throw new Error(messages.files.failedToLoad(filePath, errorText(error)));
	}
}

function readOptionalText(filePath: string): string | null {
	if (!existsSync(filePath)) {
		return null;
	}
	try {
		return normalizeNewlines(readFileSync(filePath, "utf8"));
	} catch (error) {
		throw new Error(messages.files.failedToLoad(filePath, errorText(error)));
	}
}

function leafPath(directory: string, name: string): string {
	assertInsideResults(directory);
	return path.join(directory, leafName(name));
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

function assertInsideResults(directory: string): void {
	if (!isInsideResults(directory)) {
		throw new Error(messages.helper.invalidScenario(directory));
	}
}

function isInsideResults(directory: string): boolean {
	const relative = path.relative(
		config.paths.resultsDir,
		path.resolve(directory),
	);
	if (relative === "") {
		return true;
	}
	if (relative === ".." || relative.startsWith(`..${path.sep}`)) {
		return false;
	}
	return !path.isAbsolute(relative);
}

function relativeId(directory: string): string {
	const relative = path.relative(config.paths.resultsDir, directory);
	if (!relative) {
		return "";
	}
	return relative.split(path.sep).join("/");
}

function isEvaluationJson(name: string): boolean {
	return name.startsWith("evaluation-") && name.endsWith(".json");
}

function evaluationModelName(fileName: string): string {
	const stem = fileName.slice(0, -".json".length);
	const prefix = "evaluation-";
	return stem.startsWith(prefix) ? stem.slice(prefix.length) : stem;
}

function normalizeNewlines(content: string): string {
	return content.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
}

function compareText(left: string, right: string): number {
	if (left < right) {
		return -1;
	}
	if (left > right) {
		return 1;
	}
	return 0;
}
