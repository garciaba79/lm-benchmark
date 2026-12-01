import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { activeModelsJson } from "../models/recordJson.js";
import type { ActiveModel } from "../models/types.js";
import { errorText } from "../utils.js";
import { commitWrites, type PendingWrite, stageWrite } from "./atomicWrite.js";

export type ModelScope = "active" | "inactive" | "all";

export type ActiveModelsStorage = {
	load(scope?: ModelScope): Promise<ActiveModel[]>;
	save(models: ActiveModel[]): Promise<void>;
};

export const fileActiveModels: ActiveModelsStorage = {
	async load() {
		return readActiveModels(config.paths.modelsPath);
	},
	async save(models) {
		const pending: PendingWrite[] = [];
		try {
			pending.push(
				stageWrite(config.paths.modelsPath, activeModelsJson(models)),
			);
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

function readActiveModels(filePath: string): ActiveModel[] {
	if (!existsSync(filePath)) {
		throw new Error(messages.files.missing(filePath));
	}
	let parsed: unknown;
	try {
		parsed = JSON.parse(readFileSync(filePath, "utf8"));
	} catch (error) {
		throw new Error(messages.files.failedToLoad(filePath, errorText(error)));
	}
	if (!Array.isArray(parsed)) {
		throw new Error(messages.models.notAList(filePath));
	}
	return parsed as ActiveModel[];
}
