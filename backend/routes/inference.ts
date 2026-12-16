/**
 * Inference fields and overrides for one scenario and one model.
 * Reading does not create a document. A save stores only overridden fields.
 */

import type { Context, Hono } from "hono";
import type { InferenceValue } from "../../shared/types/inferenceOverride.js";
import { isRecord } from "../db/documents.js";
import {
	deleteInferenceOverride,
	listInferenceOverrides,
	upsertInferenceOverride,
} from "../db/inferenceOverrides.js";
import { modelFields } from "../services/inference/modelFields.js";
import { messages } from "../services/messages.js";
import { recordNotification } from "../services/notifications/record.js";
import { WorkflowBusyError } from "../services/process/busy.js";

export function registerInferenceRoutes(app: Hono): void {
	app.get("/api/inference-fields", async (c) => {
		const model = c.req.query("model")?.trim() ?? "";
		if (!model) {
			return c.json({ error: messages.inference.invalidBody }, 400);
		}
		try {
			return c.json(await modelFields(model));
		} catch (error) {
			return failure(c, error, false);
		}
	});
	app.get("/api/inference-overrides", async (c) => {
		const scenario = c.req.query("scenario")?.trim() || undefined;
		try {
			const overrides = await listInferenceOverrides(scenario);
			return c.json({
				overrides: overrides.map((document) => ({
					scenario: document.scenario,
					key: document.key,
					inference: document.inference,
					updated: document.updated,
				})),
			});
		} catch (error) {
			return failure(c, error, false);
		}
	});
	app.put("/api/inference-overrides", async (c) => {
		const body = await readBody(c);
		const parsed = body ? parseOverride(body) : null;
		if (!parsed) {
			return c.json({ error: messages.inference.invalidBody }, 400);
		}
		try {
			await upsertInferenceOverride(
				parsed.scenario,
				parsed.key,
				parsed.values,
				parsed.defaults,
			);
			return c.json({ scenario: parsed.scenario, key: parsed.key });
		} catch (error) {
			return failure(c, error, messages.inference.saveFailed);
		}
	});
	app.delete("/api/inference-overrides", async (c) => {
		const body = await readBody(c);
		const parsed = body ? parseIdentity(body) : null;
		if (!parsed) {
			return c.json({ error: messages.inference.invalidBody }, 400);
		}
		try {
			const removed = await deleteInferenceOverride(
				parsed.scenario,
				parsed.key,
			);
			if (!removed) {
				return c.json({ error: messages.inference.missing }, 404);
			}
			return c.json({ scenario: parsed.scenario, key: parsed.key });
		} catch (error) {
			return failure(c, error, messages.inference.deleteFailed);
		}
	});
}

function parseIdentity(
	body: Record<string, unknown>,
): { scenario: string; key: string } | null {
	if (typeof body.scenario !== "string" || !body.scenario.trim()) {
		return null;
	}
	if (typeof body.key !== "string" || !body.key.trim()) {
		return null;
	}
	return { scenario: body.scenario.trim(), key: body.key.trim() };
}

function parseOverride(body: Record<string, unknown>): {
	scenario: string;
	key: string;
	values: Record<string, InferenceValue>;
	defaults: Record<string, InferenceValue>;
} | null {
	const identity = parseIdentity(body);
	const values = valueMap(body.values);
	const defaults = valueMap(body.defaults);
	if (!identity || !values || !defaults) {
		return null;
	}
	return { ...identity, values, defaults };
}

function valueMap(value: unknown): Record<string, InferenceValue> | null {
	if (!isRecord(value)) {
		return null;
	}
	const next: Record<string, InferenceValue> = {};
	for (const [key, item] of Object.entries(value)) {
		if (!key.trim() || key.startsWith("$")) {
			return null;
		}
		if (typeof item === "string" || typeof item === "boolean") {
			next[key] = item;
			continue;
		}
		if (typeof item === "number" && Number.isFinite(item)) {
			next[key] = item;
			continue;
		}
		return null;
	}
	return next;
}

async function readBody(c: Context): Promise<Record<string, unknown> | null> {
	try {
		const body: unknown = await c.req.json();
		return isRecord(body) ? body : null;
	} catch {
		return null;
	}
}

function failure(c: Context, error: unknown, title: string | false): Response {
	if (title) {
		void recordNotification({
			level: "error",
			title,
			source: "inference",
		});
	}
	if (error instanceof WorkflowBusyError) {
		return c.json({ error: error.message }, 409);
	}
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.inference.unavailable }, 503);
}
