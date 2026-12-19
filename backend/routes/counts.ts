/**
 * Read stored counts for Results, Evaluations, and Evaluate.
 */

import type { Context, Hono } from "hono";
import { loadPageCounts } from "../db/pageCounts.js";
import { messages } from "../services/messages.js";

export function registerCountRoutes(app: Hono): void {
	app.get("/api/counts", async (c) => {
		try {
			return c.json(await loadPageCounts());
		} catch (error) {
			return unavailable(c, error);
		}
	});
}

function unavailable(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.counts.unavailable }, 503);
}
