/**
 * Default system prompt copied into scenarios created in the app.
 */

import type { Context, Hono } from "hono";
import { messages } from "../services/messages.js";
import { recordNotification } from "../services/notifications/record.js";
import { WorkflowBusyError } from "../services/process/busy.js";
import { SettingsError } from "../services/settings/document.js";
import {
	getDefaultSystemPrompt,
	saveDefaultSystemPrompt,
} from "../services/settings/scenarioPrompt.js";

export function registerScenarioPromptRoutes(app: Hono): void {
	app.get("/api/scenario-prompt", async (c) => {
		try {
			return c.json({ prompt: await getDefaultSystemPrompt() });
		} catch (error) {
			return failure(c, error, false);
		}
	});
	app.put("/api/scenario-prompt", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.settings.invalidPrompt }, 400);
		}
		try {
			return c.json({ prompt: await saveDefaultSystemPrompt(body) });
		} catch (error) {
			return failure(c, error, messages.settings.promptSaveFailed);
		}
	});
}

function failure(c: Context, error: unknown, title: string | false): Response {
	if (title) {
		void recordNotification({
			level: "error",
			title,
			source: "settings",
		});
	}
	if (error instanceof WorkflowBusyError) {
		return c.json({ error: error.message }, 409);
	}
	if (error instanceof SettingsError) {
		return c.json({ error: error.message }, 400);
	}
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.settings.promptUnavailable }, 503);
}
