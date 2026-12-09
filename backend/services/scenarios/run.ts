import { helperStore, jobStore, scenarioStore } from "../../db/store.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { recordNotification } from "../notifications/record.js";
import {
	type JobControl,
	type JobHandle,
	JobType,
	startJob,
} from "../process/job.js";
import { activateSettings } from "../settings/runtime.js";
import type { CatalogWrite } from "../storage/scenarioFiles.js";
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
	return startJob(
		async (log, control) => {
			try {
				const outcome = await execute(options, log);
				if (!outcome) {
					return;
				}
				await recordScenarioOutcome(outcome, control, log);
			} catch (error) {
				if (options.dryRun !== true) {
					await recordNotification(
						{
							level: "error",
							title: messages.notifications.scenariosFailed,
							source: "scenarios",
							body: errorText(error),
						},
						log,
					);
				}
				throw error;
			}
		},
		{
			type: JobType.Scenarios,
			jobs: jobStore(),
			dryRun: options.dryRun === true,
		},
	);
}

export async function execute(
	options: ScenariosOptions,
	log: (line: string) => void,
): Promise<CatalogWrite | null> {
	await activateSettings();
	if (options.dryRun) {
		log(
			messages.scenarios.dryRun(config.paths.scenariosDir, helperSummaryUrl()),
		);
		return null;
	}
	const scenarios = scenarioStore();
	if (!(await scenarios.scenariosDirectoryExists())) {
		log(messages.scenarios.folderMissing(config.paths.scenariosDir));
		return writeScenarioFiles(scenariosJson([]), null, log);
	}
	const records = await loadScenarioRecords();
	const written = await writeScenarioFiles(
		scenariosJson(records),
		scenariosMarkdown(records),
		log,
	);
	log(messages.scenarios.wroteJson(records.length));
	await writeHelperSummary(records, log);
	log(messages.scenarios.defaultMode(config.defaultMode));
	return written;
}

async function recordScenarioOutcome(
	outcome: CatalogWrite,
	control: JobControl,
	log: (line: string) => void,
): Promise<void> {
	const count = outcome.added + outcome.changed;
	const removed =
		outcome.removed > 0
			? messages.notifications.scenariosLeft(outcome.removed)
			: null;
	if (control.aborted()) {
		const detail = messages.notifications.scenariosUpdated(count);
		await recordNotification(
			{
				level: "warn",
				title: messages.notifications.scenariosInterrupted,
				source: "scenarios",
				body: removed ? `${detail}. ${removed}` : `${detail}.`,
			},
			log,
		);
		return;
	}
	await recordNotification(
		{
			level: "success",
			title: messages.notifications.scenariosUpdated(count),
			source: "scenarios",
			body: removed,
		},
		log,
	);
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
): Promise<CatalogWrite> {
	try {
		return await scenarioStore().saveScenarioList(json, markdown);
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
