import { helperStore, jobStore, scenarioStore } from "../../db/store.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { type JobHandle, JobType, startJob } from "../process/job.js";
import { activateSettings } from "../settings/runtime.js";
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
	return startJob((log) => execute(options, log), {
		type: JobType.Scenarios,
		jobs: jobStore(),
		dryRun: options.dryRun === true,
	});
}

export async function execute(
	options: ScenariosOptions,
	log: (line: string) => void,
): Promise<void> {
	await activateSettings();
	if (options.dryRun) {
		log(
			messages.scenarios.dryRun(config.paths.scenariosDir, helperSummaryUrl()),
		);
		return;
	}
	const scenarios = scenarioStore();
	if (!(await scenarios.scenariosDirectoryExists())) {
		log(messages.scenarios.folderMissing(config.paths.scenariosDir));
		await writeScenarioFiles(scenariosJson([]), null, log);
		return;
	}
	const records = await loadScenarioRecords();
	await writeScenarioFiles(
		scenariosJson(records),
		scenariosMarkdown(records),
		log,
	);
	log(messages.scenarios.wroteJson(records.length));
	await writeHelperSummary(records, log);
	log(messages.scenarios.defaultMode(config.defaultMode));
}

export async function loadScenarioRecords(): Promise<ScenarioRecord[]> {
	const scenarios = scenarioStore();
	const modelKeys = activeModelKeys(await scenarios.readModelsJson());
	const modes = savedModes(await scenarios.readScenariosJson());
	const settings = {
		defaultMode: config.defaultMode,
		requireTestJson: config.requireTestJson,
		requireAtLeastOneQuestion: config.requireAtLeastOneQuestion,
	};
	const ids = await scenarios.scenarioIds();
	const records: ScenarioRecord[] = [];
	for (const id of ids) {
		const data = await scenarios.readTestJson(id);
		const mtimes: (number | null)[] = [];
		for (const key of modelKeys) {
			mtimes.push(await scenarios.resultMtimeMs(id, key));
		}
		records.push(
			assembleScenario(
				{
					id,
					hasQuestions: await scenarios.hasQuestionFile(id),
					testFileExists: await scenarios.testJsonExists(id),
					test: testFields(data),
				},
				completionFromMtimes(mtimes),
				modes,
				settings,
			),
		);
	}
	return records;
}

async function writeScenarioFiles(
	json: string,
	markdown: string | null,
	log: (line: string) => void,
): Promise<void> {
	try {
		await scenarioStore().saveScenarioList(json, markdown);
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
		infoPath = await helperStore().saveScenarios({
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
