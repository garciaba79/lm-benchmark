/**
 * Read and mark stored scenarios. Benchmark and evaluate stay on the shells
 * and on POST /api/jobs.
 */

import type { Context, Hono } from "hono";
import {
	type PurgeScope,
	purgeScopes,
	type ScenarioListFilter,
	scenarioListFilters,
} from "../../shared/types/scenarioView.js";
import {
	markScenario,
	purgeMarked,
	restoreScenario,
} from "../db/scenarioDeletion.js";
import {
	createScenario,
	getScenarioDetail,
	listScenarioCategories,
	ScenarioDraftError,
	saveScenarioDraft,
} from "../db/scenarioDetail.js";
import { ScenarioKeyError } from "../db/scenarioRename.js";
import { listScenarioViews } from "../db/scenarioViews.js";
import { messages } from "../services/messages.js";
import { WorkflowBusyError } from "../services/process/busy.js";
import { listInferenceOptions } from "../services/scenarios/inferenceOptions.js";

export function registerScenarioRoutes(app: Hono): void {
	app.get("/api/scenarios", async (c) => {
		const filter = readFilter(c.req.query("filter"));
		if (!filter) {
			return c.json({ error: messages.scenarios.invalidFilter }, 400);
		}
		try {
			return c.json(await listScenarioViews(filter));
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.post("/api/scenarios", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.scenarios.invalidDraft }, 400);
		}
		try {
			return c.json(await createScenario(body));
		} catch (error) {
			return saveError(c, error);
		}
	});
	app.get("/api/scenarios/categories", async (c) => {
		try {
			const except = c.req.query("except")?.trim();
			return c.json(await listScenarioCategories(except || undefined));
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.post("/api/scenarios/delete", async (c) => {
		try {
			const scenario = await readScenarioKey(c);
			if (!scenario) {
				return c.json({ error: messages.scenarios.missing }, 400);
			}
			const marked = await markScenario(scenario);
			if (!marked) {
				return c.json({ error: messages.scenarios.missing }, 404);
			}
			return c.json({ scenario });
		} catch (error) {
			return failedAction(c, error);
		}
	});
	app.post("/api/scenarios/restore", async (c) => {
		try {
			const scenario = await readScenarioKey(c);
			if (!scenario) {
				return c.json({ error: messages.scenarios.missing }, 400);
			}
			const restored = await restoreScenario(scenario);
			if (!restored) {
				return c.json({ error: messages.scenarios.missing }, 404);
			}
			return c.json({ scenario });
		} catch (error) {
			return failedAction(c, error);
		}
	});
	app.post("/api/scenarios/purge", async (c) => {
		const scope = await readScope(c);
		if (!scope) {
			return c.json({ error: messages.scenarios.invalidPurge }, 400);
		}
		try {
			return c.json(await purgeMarked(scope));
		} catch (error) {
			return failedAction(c, error);
		}
	});
	app.get("/api/scenarios/inference-options", async (c) => {
		try {
			return c.json(await listInferenceOptions());
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.get("/api/scenarios/:id", async (c) => {
		const scenario = readScenarioId(c.req.param("id"));
		if (!scenario) {
			return c.json({ error: messages.scenarios.missing }, 400);
		}
		try {
			const detail = await getScenarioDetail(scenario);
			if (!detail) {
				return c.json({ error: messages.scenarios.missing }, 404);
			}
			return c.json(detail);
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.put("/api/scenarios/:id", async (c) => {
		const scenario = readScenarioId(c.req.param("id"));
		if (!scenario) {
			return c.json({ error: messages.scenarios.missing }, 400);
		}
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.scenarios.invalidDraft }, 400);
		}
		try {
			const detail = await saveScenarioDraft(scenario, body);
			if (!detail) {
				return c.json({ error: messages.scenarios.missing }, 404);
			}
			return c.json(detail);
		} catch (error) {
			return saveError(c, error);
		}
	});
}

function saveError(c: Context, error: unknown): Response {
	if (
		error instanceof ScenarioDraftError ||
		error instanceof ScenarioKeyError
	) {
		const status = error.message === messages.scenarios.inactive ? 409 : 400;
		return c.json({ error: error.message }, status);
	}
	const blocked = busyResponse(c, error);
	if (blocked) {
		return blocked;
	}
	return failed(c, error, messages.scenarios.saveUnavailable);
}

function readScenarioId(value: string | undefined): string | null {
	if (!value) {
		return null;
	}
	let decoded = value;
	try {
		decoded = decodeURIComponent(value);
	} catch {
		decoded = value;
	}
	const trimmed = decoded.trim();
	if (!trimmed || trimmed.includes("\0")) {
		return null;
	}
	return trimmed;
}

function readFilter(value: string | undefined): ScenarioListFilter | null {
	if (!value) {
		return "active";
	}
	if (scenarioListFilters.includes(value as ScenarioListFilter)) {
		return value as ScenarioListFilter;
	}
	return null;
}

async function readScenarioKey(c: Context): Promise<string | null> {
	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return null;
	}
	if (!body || typeof body !== "object") {
		return null;
	}
	const record = body as { scenario?: unknown; id?: unknown };
	const id = typeof record.id === "string" ? record.id.trim() : "";
	if (id) {
		const detail = await getScenarioDetail(id);
		return detail?.scenario ?? null;
	}
	if (typeof record.scenario !== "string") {
		return null;
	}
	const trimmed = record.scenario.trim();
	if (!trimmed) {
		return null;
	}
	return trimmed;
}

async function readScope(c: Context): Promise<PurgeScope | null> {
	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return null;
	}
	if (!body || typeof body !== "object" || !("scope" in body)) {
		return null;
	}
	const scope = (body as { scope?: unknown }).scope;
	if (purgeScopes.includes(scope as PurgeScope)) {
		return scope as PurgeScope;
	}
	return null;
}

function unavailable(c: Context, error: unknown): Response {
	return failed(c, error, messages.scenarios.unavailable);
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

function failed(c: Context, error: unknown, message: string): Response {
	const detail = error instanceof Error ? error.message : String(error);
	console.error(detail);
	return c.json({ error: message }, 503);
}
