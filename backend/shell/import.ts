import { type ImportOptions, run } from "../services/import/run.js";
import { messages } from "../services/messages.js";
import { follow } from "../services/process/follow.js";

const options = readOptions(process.argv.slice(2));
const code = await follow(run(options));
process.exit(code);

function readOptions(argv: string[]): ImportOptions {
	let dryRun = false;
	for (const arg of argv) {
		if (arg === "--dry-run") {
			dryRun = true;
			continue;
		}
		console.log(messages.import.unknownOption(arg));
		process.exit(1);
	}
	return { dryRun };
}
