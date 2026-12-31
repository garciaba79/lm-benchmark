import { type ImportOptions, run } from "../services/import/run.js";
import { messages } from "../services/messages.js";
import { follow } from "../services/process/follow.js";

const options = readOptions(process.argv.slice(2));
const code = await follow(run(options));
process.exit(code);

function readOptions(argv: string[]): ImportOptions {
	let dryRun = false;
	let jsonPath: string | undefined;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] ?? "";
		if (arg === "--dry-run") {
			dryRun = true;
			continue;
		}
		if (arg === "--json") {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				console.log(messages.import.jsonOptionMissing);
				process.exit(1);
			}
			jsonPath = value;
			index += 1;
			continue;
		}
		console.log(messages.import.unknownOption(arg));
		process.exit(1);
	}
	return { dryRun, jsonPath };
}
