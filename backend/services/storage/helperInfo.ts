import { existsSync, readFileSync, unlinkSync } from "node:fs";
import path from "node:path";
import { config } from "../config.js";
import { type HelperInfo, infoMarkdown } from "../infoView.js";
import { messages } from "../messages.js";
import { errorText } from "../utils.js";
import { commitWrites, type PendingWrite, stageWrite } from "./atomicWrite.js";
import { pythonFileText } from "./pythonText.js";

export type HelperInfoStorage = {
	loadScenarios(): Promise<HelperInfo | null>;
	saveScenarios(info: HelperInfo): Promise<string | null>;
	loadScenario(scenarioId: string): Promise<HelperInfo | null>;
	saveScenario(scenarioId: string, info: HelperInfo): Promise<string | null>;
};

function isHelperInfo(value: unknown): value is HelperInfo {
	if (!value || typeof value !== "object") {
		return false;
	}
	return typeof (value as HelperInfo).helper_summary === "string";
}

function readHelperInfo(filePath: string): HelperInfo | null {
	if (!existsSync(filePath)) {
		return null;
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		throw new Error(messages.helper.invalidJson(filePath, errorText(error)));
	}
	if (!isHelperInfo(parsed)) {
		throw new Error(messages.helper.invalidRecord(filePath));
	}
	return { helper_summary: parsed.helper_summary };
}

function scenarioDir(scenarioId: string): string {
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
	return path.join(config.paths.resultsDir, ...parts);
}

function savePair(
	jsonPath: string,
	mdPath: string,
	info: HelperInfo,
): string | null {
	const markdown = infoMarkdown(info);
	if (!markdown) {
		return null;
	}
	const record: HelperInfo = { helper_summary: info.helper_summary.trim() };
	const pending: PendingWrite[] = [];
	try {
		pending.push(stageWrite(jsonPath, `${JSON.stringify(record, null, 2)}\n`));
		pending.push(stageWrite(mdPath, pythonFileText(markdown)));
		commitWrites(pending);
	} catch (error) {
		for (const item of pending) {
			if (existsSync(item.temporary)) {
				unlinkSync(item.temporary);
			}
		}
		throw error;
	}
	return mdPath;
}

export const fileHelperInfoStorage: HelperInfoStorage = {
	async loadScenarios() {
		return readHelperInfo(config.paths.scenariosInfoJson);
	},
	async saveScenarios(info) {
		return savePair(
			config.paths.scenariosInfoJson,
			config.paths.scenariosInfoMd,
			info,
		);
	},
	async loadScenario(scenarioId) {
		return readHelperInfo(path.join(scenarioDir(scenarioId), "info.json"));
	},
	async saveScenario(scenarioId, info) {
		const dir = scenarioDir(scenarioId);
		return savePair(
			path.join(dir, "info.json"),
			path.join(dir, "info.md"),
			info,
		);
	},
};
