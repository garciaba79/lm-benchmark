/**
 * Read and write the default system prompt on the settings document.
 * Changing it does not update existing scenarios and does not wipe data.
 */

import { isRecord } from "../../db/documents.js";
import {
	ensureSettingsDocument,
	saveSettingsDocument,
} from "../../db/settings/store.js";
import { messages } from "../messages.js";
import { assertWorkflowIdle } from "../process/busy.js";
import { SettingsError } from "./document.js";

export async function getDefaultSystemPrompt(): Promise<string> {
	const document = await ensureSettingsDocument();
	return document.defaultSystemPrompt;
}

export async function saveDefaultSystemPrompt(body: unknown): Promise<string> {
	const prompt = parsePrompt(body);
	await assertWorkflowIdle();
	const current = await ensureSettingsDocument();
	const next = {
		...current,
		defaultSystemPrompt: prompt,
		updated: new Date().toISOString(),
	};
	await saveSettingsDocument(next);
	return prompt;
}

function parsePrompt(body: unknown): string {
	if (!isRecord(body) || typeof body.prompt !== "string") {
		throw new SettingsError(messages.settings.invalidPrompt);
	}
	return body.prompt.replaceAll("\r\n", "\n").replaceAll("\r", "\n");
}
