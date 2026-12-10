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
import { listScenarioViews } from "../db/scenarioViews.js";
import { messages } from "../services/messages.js";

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
	app.post("/api/scenarios/delete", async (c) => {
		const scenario = await readScenario(c);
		if (!scenario) {
			return c.json({ error: messages.scenarios.missing }, 400);
		}
		try {
			const marked = await markScenario(scenario);
			if (!marked) {
				return c.json({ error: messages.scenarios.missing }, 404);
			}
			return c.json({ scenario });
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.post("/api/scenarios/restore", async (c) => {
		const scenario = await readScenario(c);
		if (!scenario) {
			return c.json({ error: messages.scenarios.missing }, 400);
		}
		try {
			const restored = await restoreScenario(scenario);
			if (!restored) {
				return c.json({ error: messages.scenarios.missing }, 404);
			}
			return c.json({ scenario });
		} catch (error) {
			return unavailable(c, error);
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
			return unavailable(c, error);
		}
	});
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

async function readScenario(c: Context): Promise<string | null> {
	let body: unknown;
	try {
		body = await c.req.json();
	} catch {
		return null;
	}
	if (!body || typeof body !== "object" || !("scenario" in body)) {
		return null;
	}
	const scenario = (body as { scenario?: unknown }).scenario;
	if (typeof scenario !== "string") {
		return null;
	}
	const trimmed = scenario.trim();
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
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.scenarios.unavailable }, 503);
}
