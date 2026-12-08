// Stays up to serve GET /api/settings. It does not start a job.
import { serve } from "@hono/node-server";
import { createApp } from "../routes/app.js";
import { config } from "../services/config.js";
import { messages } from "../services/messages.js";

const args = process.argv.slice(2);
if (args.length > 0) {
	console.log(messages.settings.unknownOption(args[0] ?? ""));
	process.exit(1);
}

const app = createApp();
const port = config.apiPort;

serve(
	{
		fetch: app.fetch,
		hostname: "127.0.0.1",
		port,
	},
	() => {
		console.log(messages.settings.listening(port));
	},
);
