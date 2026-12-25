/**
 * Read and delete stored evaluations. Starting a run stays on POST /api/jobs.
 */

import type { Context, Hono } from "hono";
import type { ScenarioDocument } from "../../shared/types/scenario.js";
import { isDocumentId } from "../../shared/types/scenarioKey.js";
import {
	deleteEvaluation,
	deleteScenarioEvaluations,
} from "../db/associated.js";
import { getDb } from "../db/connection.js";
import {
	listEvaluationCatalog,
	listEvaluationIndex,
	loadEvaluationReport,
} from "../db/evaluationViews.js";
import { collections } from "../db/setup-indexes.js";
import { messages } from "../services/messages.js";
import {
	assertWorkflowIdle,
	WorkflowBusyError,
} from "../services/process/busy.js";

export function registerEvaluationRoutes(app: Hono): void {
	app.get("/api/evaluations", async (c) => {
		try {
			return c.json(await listEvaluationIndex());
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.get("/api/evaluations/list", async (c) => {
		try {
			return c.json(await listEvaluationCatalog());
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.get("/api/evaluations/:scenarioId/:provider/:model", async (c) => {
		try {
			const report = await loadEvaluationReport(
				decodePart(c.req.param("scenarioId")),
				decodePart(c.req.param("provider")),
				decodePart(c.req.param("model")),
			);
			if (!report) {
				return c.json({ error: messages.evaluations.notFound }, 404);
			}
			return c.json(report);
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.post("/api/evaluations/delete", async (c) => {
		try {
			const body = await readBody(c);
			if (!body) {
				return c.json({ error: messages.evaluations.invalidBody }, 400);
			}
			const scenario = await scenarioKey(body.scenarioId);
			if (!scenario) {
				return c.json({ error: messages.evaluations.notFound }, 404);
			}
			await assertWorkflowIdle();
			await deleteEvaluation(scenario, body.provider, body.model);
			return c.json({ scenarioId: body.scenarioId });
		} catch (error) {
			return failedAction(c, error);
		}
	});
	app.post("/api/evaluations/delete-scenario", async (c) => {
		try {
			const body = await readScenarioBody(c);
			if (!body) {
				return c.json({ error: messages.evaluations.invalidBody }, 400);
			}
			const scenario = await scenarioKey(body.scenarioId);
			if (!scenario) {
				return c.json({ error: messages.evaluations.notFound }, 404);
			}
			await assertWorkflowIdle();
			await deleteScenarioEvaluations(scenario);
			return c.json({ scenarioId: body.scenarioId });
		} catch (error) {
			return failedAction(c, error);
		}
	});
}

async function scenarioKey(id: string): Promise<string | null> {
	if (!isDocumentId(id)) {
		return null;
	}
	const db = await getDb();
	const scenario = await db
		.collection<ScenarioDocument>(collections.scenarios)
		.findOne({ _id: id }, { projection: { scenario: 1 } });
	const key = scenario?.scenario?.trim() ?? "";
	return key || null;
}

async function readBody(c: Context): Promise<{
	scenarioId: string;
	provider: string;
	model: string;
} | null> {
	let value: unknown;
	try {
		value = await c.req.json();
	} catch {
		return null;
	}
	if (!isRecord(value)) {
		return null;
	}
	const scenarioId = text(value.scenarioId);
	const provider = text(value.provider);
	const model = text(value.model);
	if (!scenarioId || !provider || !model) {
		return null;
	}
	return { scenarioId, provider, model };
}

async function readScenarioBody(
	c: Context,
): Promise<{ scenarioId: string } | null> {
	let value: unknown;
	try {
		value = await c.req.json();
	} catch {
		return null;
	}
	if (!isRecord(value)) {
		return null;
	}
	const scenarioId = text(value.scenarioId);
	if (!scenarioId) {
		return null;
	}
	return { scenarioId };
}

function decodePart(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

function unavailable(c: Context, error: unknown): Response {
	const blocked = busyResponse(c, error);
	if (blocked) {
		return blocked;
	}
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.evaluations.unavailable }, 503);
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
