import { Hono } from "hono";
import { getSettingsStatus } from "../services/settings/status.js";

export function createApp(): Hono {
	const app = new Hono();
	app.get("/api/settings", (c) => c.json(getSettingsStatus()));
	return app;
}
