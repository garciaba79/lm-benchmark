import {
	type RunOptions,
	run,
	unloadLoadedModels,
} from "../services/benchmark/run.js";
import { type ScenarioMode, scenarioModes } from "../services/config.js";
import { messages } from "../services/messages.js";
import { follow } from "../services/process/follow.js";

let stopping = false;
process.on("SIGINT", () => {
	if (stopping) {
		return;
	}
	stopping = true;
	console.log(messages.run.interrupted);
	console.log(messages.run.unloadingAfterInterrupt);
	void unloadLoadedModels((line) => {
		console.log(line);
	}).finally(() => {
		console.log(messages.run.shutdownComplete);
		process.exit(130);
	});
});

const options = readOptions(process.argv.slice(2));
const code = await follow(run(options));
process.exit(code);

function readOptions(argv: string[]): RunOptions {
	let dryRun = false;
	let scenario: string | undefined;
	let forceMode: ScenarioMode | undefined;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] ?? "";
		if (arg === "--dry-run") {
			dryRun = true;
			continue;
		}
		if (arg === "--scenario") {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				console.log(messages.run.scenarioOptionMissing);
				process.exit(1);
			}
			scenario = value;
			index += 1;
			continue;
		}
		if (arg === "--force-mode") {
			const value = argv[index + 1] ?? "";
			if (!isMode(value)) {
				console.log(messages.run.forceModeInvalid(value || "missing"));
				process.exit(1);
			}
			forceMode = value;
			index += 1;
			continue;
		}
		console.log(messages.run.unknownOption(arg));
		process.exit(1);
	}
	return { dryRun, scenario, forceMode };
}

function isMode(value: string): value is ScenarioMode {
	return scenarioModes.includes(value as ScenarioMode);
}
