// Stays up for the settings API, the console stream, and workflow routes.
import { serve } from "@hono/node-server";
import { ensureSchemaMeta } from "../db/schemaMeta.js";
import { ensureIndexes } from "../db/setup-indexes.js";
import { createApp } from "../routes/app.js";
import { config } from "../services/config.js";
import { scheduleMaintenance } from "../services/maintenance/run.js";
import { messages } from "../services/messages.js";
import { errorText } from "../services/utils.js";

const args = process.argv.slice(2);
if (args.length > 0) {
	console.log(messages.settings.unknownOption(args[0] ?? ""));
	process.exit(1);
}

const app = createApp();
const port = config.apiPort;

void ensureIndexes()
	.then(() => ensureSchemaMeta())
	.catch((error: unknown) => {
		console.error(errorText(error));
	});

serve(
	{
		fetch: app.fetch,
		hostname: "127.0.0.1",
		port,
	},
	() => {
		console.log(messages.settings.listening(port));
		scheduleMaintenance({ delayMs: config.maintenanceDelayMs });
	},
);
