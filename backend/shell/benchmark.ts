import { cancel, run } from "../services/benchmark/run.js";
import type {
	BenchmarkAction,
	RunOptions,
} from "../services/benchmark/types.js";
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
	console.log(messages.run.interrupted);
	if (active) {
		cancel(active);
	}
});

const options = readOptions(process.argv.slice(2));
active = run(options);
const code = await follow(active);
process.exit(code);

function readOptions(argv: string[]): RunOptions {
	let dryRun = false;
	let action: BenchmarkAction = "run";
	const scenarios: string[] = [];
	const models: string[] = [];
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] ?? "";
		if (arg === "--dry-run") {
			dryRun = true;
			continue;
		}
		if (arg === "--update") {
			action = "update";
			continue;
		}
		if (arg === "--scenario") {
			const value = readValue(argv, index, messages.run.scenarioOptionMissing);
			scenarios.push(value);
			index += 1;
			continue;
		}
		if (arg === "--model") {
			const value = readValue(argv, index, messages.run.modelOptionMissing);
			models.push(value);
			index += 1;
			continue;
		}
		console.log(messages.run.unknownOption(arg));
		process.exit(1);
	}
	return {
		dryRun,
		action,
		scenarios: scenarios.length > 0 ? scenarios : undefined,
		models: models.length > 0 ? models : undefined,
	};
}

function readValue(argv: string[], index: number, missing: string): string {
	const value = argv[index + 1];
	if (!value || value.startsWith("--")) {
		console.log(missing);
		process.exit(1);
	}
	return value;
}
