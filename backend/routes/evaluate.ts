/**
 * Read the Evaluate page catalog. Starting a run stays on POST /api/jobs.
 */

import type { Context, Hono } from "hono";
import {
	type EvaluationProviderId,
	evaluationProviderIds,
} from "../../shared/types/appSettings.js";
import { loadEvaluateCatalog } from "../db/evaluateCatalog.js";
import { messages } from "../services/messages.js";

export function registerEvaluateRoutes(app: Hono): void {
	app.get("/api/evaluate/catalog", async (c) => {
		const provider = c.req.query("provider")?.trim() ?? "";
		const model = c.req.query("model")?.trim() ?? "";
		if (
			!provider ||
			!model ||
			!evaluationProviderIds.includes(provider as EvaluationProviderId)
		) {
			return c.json({ error: messages.evaluations.invalidBody }, 400);
		}
		try {
			return c.json(await loadEvaluateCatalog(provider, model));
		} catch (error) {
			return unavailable(c, error);
		}
	});
}

function unavailable(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.evaluations.unavailable }, 503);
}
