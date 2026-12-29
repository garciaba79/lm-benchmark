import { type Context, Hono } from "hono";
import {
	type EvaluationProviderId,
	evaluationProviderIds,
} from "../../shared/types/appSettings.js";
import { messages } from "../services/messages.js";
import { WorkflowBusyError } from "../services/process/busy.js";
import { SettingsError } from "../services/settings/document.js";
import { listSettingsModels } from "../services/settings/modelList.js";
import { updateSettings } from "../services/settings/save.js";
import { getSettingsStatus } from "../services/settings/status.js";
import { registerBenchmarkRoutes } from "./benchmark.js";
import { registerCountRoutes } from "./counts.js";
import { registerEvaluateRoutes } from "./evaluate.js";
import { registerEvaluationRoutes } from "./evaluations.js";
import { registerEventRoutes } from "./events.js";
import { registerHealthRoutes } from "./health.js";
import { registerInferenceRoutes } from "./inference.js";
import { registerJobRoutes } from "./jobs.js";
import { registerModelRoutes } from "./models.js";
import { registerNotificationRoutes } from "./notifications.js";
import { registerPinRoutes } from "./pins.js";
import { registerResultRoutes } from "./results.js";
import { registerScenarioPromptRoutes } from "./scenarioPrompt.js";
import { registerScenarioRoutes } from "./scenarios.js";

type Role = "evaluation" | "summary";

export function createApp(): Hono {
	const app = new Hono();
	app.get("/api/settings", async (c) => {
		try {
			return c.json(await getSettingsStatus());
		} catch (error) {
			return settingsFailure(c, error);
		}
	});
	app.put("/api/settings", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.settings.invalidBody }, 400);
		}
		try {
			await updateSettings(body);
			return c.json(await getSettingsStatus());
		} catch (error) {
			return settingsFailure(c, error);
		}
	});
	registerHealthRoutes(app);
	registerEventRoutes(app);
	registerNotificationRoutes(app);
	registerJobRoutes(app);
	registerModelRoutes(app);
	registerPinRoutes(app);
	registerScenarioRoutes(app);
	registerScenarioPromptRoutes(app);
	registerInferenceRoutes(app);
	registerBenchmarkRoutes(app);
	registerEvaluateRoutes(app);
	registerEvaluationRoutes(app);
	registerResultRoutes(app);
	registerCountRoutes(app);
	app.get("/api/settings/models", async (c) => {
		try {
			const provider = readProvider(c.req.query("provider") ?? "");
			const role = readRole(c.req.query("role") ?? "");
			if (role === "summary" && provider !== "lm_studio") {
				throw new SettingsError(messages.settings.invalidBody);
			}
			return c.json(await listSettingsModels(provider, role));
		} catch (error) {
			return settingsFailure(c, error);
		}
	});
	return app;
}

function readProvider(value: string): EvaluationProviderId {
	if ((evaluationProviderIds as readonly string[]).includes(value)) {
		return value as EvaluationProviderId;
	}
	throw new SettingsError(messages.settings.invalidProvider);
}

function readRole(value: string): Role {
	if (value === "evaluation" || value === "summary") {
		return value;
	}
	throw new SettingsError(messages.settings.invalidBody);
}

function errorStatus(status: number): 400 | 502 {
	return status === 502 ? 502 : 400;
}

function settingsFailure(c: Context, error: unknown): Response {
	if (error instanceof WorkflowBusyError) {
		return c.json({ error: error.message }, 409);
	}
	if (error instanceof SettingsError) {
		return c.json({ error: error.message }, errorStatus(error.status));
	}
	if (
		error instanceof Error &&
		error.message === "The settings data key file is invalid."
	) {
		return c.json({ error: error.message }, 400);
	}
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.settings.storageUnavailable }, 503);
}
