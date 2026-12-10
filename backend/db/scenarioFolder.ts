/**
 * Keep a scenario folder aligned with the document the edit page saved.
 *
 * The folder is updated only when it already exists. Question files,
 * system.md, inference.json, and test.json stay inside that folder.
 * A parent folder is not rewritten.
 */

import {
	existsSync,
	readdirSync,
	readFileSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import path from "node:path";
import { config } from "../services/config.js";
import { pythonFileText } from "../services/storage/pythonText.js";
import { isRecord, parseJson } from "./documents.js";

export interface FolderSync {
	systemPrompt: string | null;
	inference: Record<string, string | number> | null;
	questions: string[];
	test: Record<string, unknown>;
}

export function syncScenarioFolder(
	scenarioId: string,
	draft: {
		name: string;
		description: string;
		systemPrompt: string;
		questions: string[];
		inference: Record<string, string | number> | null;
	},
): FolderSync | null {
	const dir = scenarioDirectory(scenarioId);
	if (!dir) {
		return null;
	}
	const prompt = draft.systemPrompt.trim();
	const questions = writeQuestions(dir, draft.questions);
	const test = writeTestJson(dir, draft.name, draft.description, prompt);
	const systemPrompt = writeSystemFile(dir, scenarioId, prompt);
	const inference = writeInferenceFile(dir, scenarioId, draft.inference);
	return { systemPrompt, inference, questions, test };
}

function scenarioDirectory(scenarioId: string): string | null {
	const parts = idParts(scenarioId);
	if (!parts) {
		return null;
	}
	const root = path.resolve(config.paths.scenariosDir);
	const dir = path.resolve(root, ...parts);
	const relative = path.relative(root, dir);
	if (
		relative.startsWith("..") ||
		path.isAbsolute(relative) ||
		!existsSync(dir)
	) {
		return null;
	}
	return dir;
}

function idParts(scenarioId: string): string[] | null {
	const normalized = scenarioId.replaceAll("\\", "/").trim();
	const parts = normalized.split("/");
	const invalid =
		!normalized ||
		normalized.startsWith("/") ||
		normalized.includes("\0") ||
		parts.some((part) => !part || part === "." || part === "..");
	if (invalid) {
		return null;
	}
	return parts;
}

function writeQuestions(dir: string, questions: readonly string[]): string[] {
	const stored = questions.map((question, index) => {
		const number = index + 1;
		const fileText = scenarioFileText(`${question.trim()}\n`);
		writeFileSync(path.join(dir, `question${number}.md`), fileText);
		const upper = path.join(dir, `Question${number}.md`);
		if (existsSync(upper)) {
			unlinkSync(upper);
		}
		return fileText.trim();
	});
	let names: string[] = [];
	try {
		names = readdirSync(dir);
	} catch {
		return stored;
	}
	for (const name of names) {
		const match = /^question(\d+)\.md$/i.exec(name);
		const number = match ? Number(match[1]) : 0;
		if (number > questions.length) {
			unlinkSync(path.join(dir, name));
		}
	}
	return stored;
}

function writeTestJson(
	dir: string,
	name: string,
	description: string,
	prompt: string,
): Record<string, unknown> {
	const filePath = path.join(dir, config.testJson);
	const current = existsSync(filePath)
		? parseJson(readFileSync(filePath, "utf8"))
		: {};
	const test = isRecord(current) ? { ...current } : {};
	test.name = name;
	test.description = description;
	delete test.system;
	if (prompt) {
		if (test.system_prompt === false) {
			delete test.system_prompt;
		}
	} else {
		test.system_prompt = false;
	}
	writeText(filePath, `${JSON.stringify(test, null, 2)}\n`);
	return JSON.parse(JSON.stringify(test)) as Record<string, unknown>;
}

function writeSystemFile(
	dir: string,
	scenarioId: string,
	prompt: string,
): string | null {
	const filePath = path.join(dir, "system.md");
	if (!prompt) {
		if (existsSync(filePath)) {
			unlinkSync(filePath);
		}
		return readRaw(nearestFile(scenarioId, "system.md", false));
	}
	const content = scenarioFileText(`${prompt}\n`);
	writeFileSync(filePath, content);
	return content;
}

function writeInferenceFile(
	dir: string,
	scenarioId: string,
	inference: Record<string, string | number> | null,
): Record<string, string | number> | null {
	const filePath = path.join(dir, "inference.json");
	if (inference && Object.keys(inference).length > 0) {
		writeText(filePath, `${JSON.stringify(inference, null, 2)}\n`);
		return inference;
	}
	const inherited = nearestJson(scenarioId, "inference.json");
	if (existsSync(filePath) || inherited) {
		writeText(filePath, "{}\n");
		return {};
	}
	return null;
}

function readRaw(filePath: string | null): string | null {
	if (!filePath) {
		return null;
	}
	return readFileSync(filePath, "utf8");
}

function nearestJson(scenarioId: string, filename: string): boolean {
	return nearestFile(scenarioId, filename, false) !== null;
}

function nearestFile(
	scenarioId: string,
	filename: string,
	includeScenario: boolean,
): string | null {
	const parts = idParts(scenarioId);
	if (!parts) {
		return null;
	}
	const start = includeScenario ? parts.length : parts.length - 1;
	for (let length = start; length >= 0; length -= 1) {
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

function writeText(filePath: string, content: string): void {
	writeFileSync(filePath, scenarioFileText(content));
}

/** Match the line endings `pnpm scenarios` reads back on this platform. */
function scenarioFileText(content: string): string {
	const normalized = content.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
	return pythonFileText(normalized);
}
