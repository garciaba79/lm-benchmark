import type { EvaluateOptions } from "../services/evaluate/run.js";
import { cancel, run } from "../services/evaluate/run.js";
import { messages } from "../services/messages.js";
import { follow } from "../services/process/follow.js";
import type { JobHandle } from "../services/process/job.js";

let stopping = false;
let active: JobHandle | undefined;
process.on("SIGINT", () => {
	if (stopping) {
		return;
	}
	stopping = true;
	console.log(messages.evaluate.interrupted);
	if (active) {
		cancel(active);
	}
});

const options = readOptions(process.argv.slice(2));
active = run(options);
const code = await follow(active);
process.exit(code);

function readOptions(argv: string[]): EvaluateOptions {
	let dryRun = false;
	let force = false;
	let scenario: string | undefined;
	const models: string[] = [];
	let batchSize: number | undefined;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] ?? "";
		if (arg === "--dry-run") {
			dryRun = true;
			continue;
		}
		if (arg === "--force") {
			force = true;
			continue;
		}
		if (arg === "--scenario") {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				console.log(messages.evaluate.scenarioOptionMissing);
				process.exit(1);
			}
			scenario = value;
			index += 1;
			continue;
		}
		if (arg === "--model") {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				console.log(messages.evaluate.modelOptionMissing);
				process.exit(1);
			}
			models.push(value);
			index += 1;
			continue;
		}
		if (arg === "--batch-size") {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				console.log(messages.evaluate.batchSizeOptionMissing);
				process.exit(1);
			}
			const parsed = Number(value);
			if (
				!/^[0-9]+$/.test(value) ||
				!Number.isSafeInteger(parsed) ||
				parsed < 1
			) {
				console.log(messages.evaluate.batchSizeInvalid);
				process.exit(1);
			}
			batchSize = parsed;
			index += 1;
			continue;
		}
		console.log(messages.evaluate.unknownOption(arg));
		process.exit(1);
	}
	return {
		dryRun,
		force,
		scenario,
		models: models.length > 0 ? models : undefined,
		batchSize,
	};
}
