import { type ExportOptions, run } from "../services/export/run.js";
import { messages } from "../services/messages.js";
import { follow } from "../services/process/follow.js";

const options = readOptions(process.argv.slice(2));
const code = await follow(run(options));
process.exit(code);

function readOptions(argv: string[]): ExportOptions {
	let dryRun = false;
	let exportPath: string | undefined;
	for (let index = 0; index < argv.length; index += 1) {
		const arg = argv[index] ?? "";
		if (arg === "--dry-run") {
			dryRun = true;
			continue;
		}
		if (arg === "--path") {
			const value = argv[index + 1];
			if (!value || value.startsWith("--")) {
				console.log(messages.export.pathOptionMissing);
				process.exit(1);
			}
			exportPath = value;
			index += 1;
			continue;
		}
		console.log(messages.export.unknownOption(arg));
		process.exit(1);
	}
	return { dryRun, path: exportPath };
}
