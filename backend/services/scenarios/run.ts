import { config } from "../config.js";
import { messages } from "../messages.js";
import { type JobHandle, startJob } from "../process/job.js";
import { fileHelperInfoStorage } from "../storage/helperInfo.js";
import { fileScenarioStorage } from "../storage/scenarioFiles.js";
import { errorText } from "../utils.js";
import { assembleScenario } from "./assemble.js";
import { completionFromMtimes } from "./completion.js";
import { helperSummaryUrl, requestHelperSummary } from "./helperSummary.js";
import { scenariosJson, scenariosMarkdown } from "./recordJson.js";
import { activeModelKeys, savedModes, testFields } from "./records.js";
import type { ScenarioRecord } from "./types.js";

export type ScenariosOptions = {
	dryRun?: boolean;
};

export function run(options: ScenariosOptions = {}): JobHandle {
	return startJob((log) => execute(options, log));
}

export async function execute(
	options: ScenariosOptions,
	log: (line: string) => void,
): Promise<void> {
	if (options.dryRun) {
		log(
			messages.scenarios.dryRun(
				config.paths.scenariosDir,
				config.paths.scenariosJson,
				config.paths.scenariosMd,
				helperSummaryUrl(),
			),
		);
		return;
	}
	if (!fileScenarioStorage.scenariosDirectoryExists()) {
		log(messages.scenarios.folderMissing(config.paths.scenariosDir));
		writeScenarioFiles(scenariosJson([]), null, log);
		return;
	}
	const records = loadScenarioRecords();
	writeScenarioFiles(scenariosJson(records), scenariosMarkdown(records), log);
	log(messages.scenarios.wroteJson(records.length, config.paths.scenariosJson));
	log(messages.scenarios.wrote(config.paths.scenariosMd));
	await writeHelperSummary(records, log);
	log(messages.scenarios.defaultMode(config.defaultMode));
}

export function loadScenarioRecords(): ScenarioRecord[] {
	const modelKeys = activeModelKeys(fileScenarioStorage.readModelsJson());
	const modes = savedModes(fileScenarioStorage.readScenariosJson());
	const settings = {
		defaultMode: config.defaultMode,
		requireTestJson: config.requireTestJson,
		requireAtLeastOneQuestion: config.requireAtLeastOneQuestion,
	};
	return fileScenarioStorage.scenarioIds().map((id) => {
		const data = fileScenarioStorage.readTestJson(id);
		const mtimes = modelKeys.map((key) =>
			fileScenarioStorage.resultMtimeMs(id, key),
		);
		return assembleScenario(
			{
				id,
				hasQuestions: fileScenarioStorage.hasQuestionFile(id),
				testFileExists: fileScenarioStorage.testJsonExists(id),
				test: testFields(data),
			},
			completionFromMtimes(mtimes),
			modes,
			settings,
		);
	});
}

function writeScenarioFiles(
	json: string,
	markdown: string | null,
	log: (line: string) => void,
): void {
	try {
		fileScenarioStorage.saveScenarioList(json, markdown);
	} catch (error) {
		log(messages.scenarios.saveFailed(errorText(error)));
		throw error;
	}
}

async function writeHelperSummary(
	records: readonly ScenarioRecord[],
	log: (line: string) => void,
): Promise<void> {
	const summary = await requestHelperSummary(records);
	if (!summary) {
		log(messages.helper.scenariosSkipped);
		return;
	}
	let infoPath: string | null;
	try {
		infoPath = fileHelperInfoStorage.saveScenarios({
			helper_summary: summary,
		});
	} catch (error) {
		log(messages.scenarios.saveFailed(errorText(error)));
		throw error;
	}
	if (!infoPath) {
		log(messages.helper.scenariosSkipped);
		return;
	}
	log(messages.scenarios.wrote(infoPath));
}
