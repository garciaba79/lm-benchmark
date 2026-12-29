/**
 * Read and delete stored results. Starting a benchmark stays on POST /api/jobs.
 */

import type { Context, Hono } from "hono";
import { deleteResult, deleteScenarioResults } from "../db/associated.js";
import { listResultIndex, loadResultView } from "../db/resultViews.js";
import { messages } from "../services/messages.js";
import {
	assertWorkflowIdle,
	WorkflowBusyError,
} from "../services/process/busy.js";

export function registerResultRoutes(app: Hono): void {
	app.get("/api/results", async (c) => {
		try {
			const scenarioId = text(c.req.query("scenarioId"));
			const modelId = text(c.req.query("modelId"));
			if (!scenarioId && !modelId) {
				return c.json(await listResultIndex());
			}
			if (!scenarioId || !modelId) {
				return c.json({ error: messages.results.invalidBody }, 400);
			}
			const result = await loadResultView(scenarioId, modelId);
			if (!result) {
				return c.json({ error: messages.results.notFound }, 404);
			}
			return c.json(result);
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.post("/api/results/delete", async (c) => {
		try {
			const body = await readPairBody(c);
			if (!body) {
				return c.json({ error: messages.results.invalidBody }, 400);
			}
			await assertWorkflowIdle();
			await deleteResult(body.scenario, body.key);
			return c.json({ scenario: body.scenario, key: body.key });
		} catch (error) {
			return failedAction(c, error);
		}
	});
	app.post("/api/results/delete-scenario", async (c) => {
		try {
			const body = await readScenarioBody(c);
			if (!body) {
				return c.json({ error: messages.results.invalidBody }, 400);
			}
			await assertWorkflowIdle();
			await deleteScenarioResults(body.scenario);
			return c.json({ scenario: body.scenario });
		} catch (error) {
			return failedAction(c, error);
		}
	});
}

async function readPairBody(
	c: Context,
): Promise<{ scenario: string; key: string } | null> {
	let value: unknown;
	try {
		value = await c.req.json();
	} catch {
		return null;
	}
	if (!isRecord(value)) {
		return null;
	}
	const scenario = text(value.scenario);
	const key = text(value.key);
	if (!scenario || !key) {
		return null;
	}
	return { scenario, key };
}

async function readScenarioBody(
	c: Context,
): Promise<{ scenario: string } | null> {
	let value: unknown;
	try {
		value = await c.req.json();
	} catch {
		return null;
	}
	if (!isRecord(value)) {
		return null;
	}
	const scenario = text(value.scenario);
	if (!scenario) {
		return null;
	}
	return { scenario };
}

function unavailable(c: Context, error: unknown): Response {
	const blocked = busyResponse(c, error);
	if (blocked) {
		return blocked;
	}
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.results.unavailable }, 503);
}

function failedAction(c: Context, error: unknown): Response {
	const blocked = busyResponse(c, error);
	if (blocked) {
		return blocked;
	}
	return unavailable(c, error);
}

function busyResponse(c: Context, error: unknown): Response | null {
	if (error instanceof WorkflowBusyError) {
		return c.json({ error: error.message }, 409);
	}
	return null;
}

function text(value: unknown): string {
	return typeof value === "string" ? value.trim() : "";
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
