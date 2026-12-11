/**
 * Read the Benchmark page catalog. Starting a run stays on POST /api/jobs.
 */

import type { Context, Hono } from "hono";
import { loadBenchmarkCatalog } from "../db/benchmarkCatalog.js";
import { messages } from "../services/messages.js";

export function registerBenchmarkRoutes(app: Hono): void {
	app.get("/api/benchmark/catalog", async (c) => {
		try {
			return c.json(await loadBenchmarkCatalog());
		} catch (error) {
			return unavailable(c, error);
		}
	});
}

function unavailable(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.benchmark.unavailable }, 503);
}
