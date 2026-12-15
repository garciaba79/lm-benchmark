/**
 * Read the stored model catalog. Refresh and dry run stay on POST /api/jobs.
 */

import type { Context, Hono } from "hono";
import type { ModelFilter } from "../../shared/types/modelView.js";
import { getModelView, listModelViews } from "../db/modelViews.js";
import { removeInactiveModels } from "../services/maintenance/run.js";
import { messages } from "../services/messages.js";
import { WorkflowBusyError } from "../services/process/busy.js";

export function registerModelRoutes(app: Hono): void {
	app.get("/api/models", async (c) => {
		const filter = readFilter(c.req.query("filter"));
		if (!filter) {
			return c.json({ error: messages.models.invalidFilter }, 400);
		}
		try {
			return c.json(await listModelViews(filter));
		} catch (error) {
			return unavailable(c, error);
		}
	});
	app.post("/api/models/remove-inactive", async (c) => {
		try {
			return c.json({ removed: await removeInactiveModels() });
		} catch (error) {
			if (error instanceof WorkflowBusyError) {
				return c.json({ error: error.message }, 409);
			}
			return unavailable(c, error);
		}
	});
	app.get("/api/models/:id", async (c) => {
		try {
			const model = await getModelView(c.req.param("id"));
			if (!model) {
				return c.json({ error: messages.models.missing }, 404);
			}
			return c.json({ model });
		} catch (error) {
			return unavailable(c, error);
		}
	});
}

function readFilter(value: string | undefined): ModelFilter | null {
	if (!value) {
		return "active";
	}
	if (value === "active" || value === "inactive" || value === "all") {
		return value;
	}
	return null;
}

function unavailable(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.models.unavailable }, 503);
}
