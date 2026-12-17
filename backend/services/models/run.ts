import { saveModelsRefresh } from "../../db/appInfo.js";
import { jobStore, modelsStorage } from "../../db/store.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { recordNotification } from "../notifications/record.js";
import {
	type JobControl,
	type JobHandle,
	type JobLog,
	JobType,
	startJob,
} from "../process/job.js";
import { activateSettings } from "../settings/runtime.js";
import { errorText, reasonText } from "../utils.js";
import { buildActiveModels } from "./catalog.js";
import { fetchLmModels } from "./fetchModels.js";
import type { RawModel } from "./types.js";

export type ModelsOptions = {
	dryRun?: boolean;
};

export function run(options: ModelsOptions = {}): JobHandle {
	return startJob(
		async (log, control) => {
			try {
				const settings = await activateSettings();
				const url = `${settings.lmStudio.baseUrl}/api/v1/models`;
				if (options.dryRun) {
					log(messages.models.dryRun(url));
					return;
				}
				const saved = await refreshModels(
					url,
					settings.lmStudio.apiToken,
					log,
					control,
				);
				await recordModelsOutcome(saved, log);
			} catch (error) {
				if (options.dryRun !== true) {
					await recordNotification(
						{
							level: "error",
							title: messages.notifications.modelsFailed,
							source: "models",
							body: errorText(error),
						},
						log,
					);
				}
				throw error;
			}
		},
		{
			type: JobType.Models,
			jobs: jobStore(),
			dryRun: options.dryRun === true,
		},
	);
}

type ModelsOutcome =
	| { kind: "saved"; count: number }
	| { kind: "interrupted"; saved: number | null };

async function refreshModels(
	url: string,
	token: string,
	log: JobLog,
	control: JobControl,
): Promise<ModelsOutcome> {
	log(messages.models.fetching(url), "running");
	let raw: RawModel[];
	try {
		raw = await fetchLmModels(url, token);
	} catch (error) {
		throw new Error(messages.models.fetchFailed(reasonText(error)));
	}
	if (control.aborted()) {
		return { kind: "interrupted", saved: null };
	}
	const models = buildActiveModels(raw, {
		reverseParams: config.reverseParams,
		reverseName: config.reverseName,
		reverseSize: config.reverseSize,
	});
	try {
		// The saved list is the LM Studio catalog. Missing models stay
		// stored and are marked inactive.
		await modelsStorage().save(models);
		await saveModelsRefresh(new Date().toISOString());
	} catch (error) {
		log(messages.models.saveFailed(errorText(error)));
		throw error;
	}
	log(messages.models.wrote(models.length));
	log(messages.models.replaced);
	log(messages.models.handEdits);
	if (control.aborted()) {
		return { kind: "interrupted", saved: models.length };
	}
	return { kind: "saved", count: models.length };
}

async function recordModelsOutcome(
	outcome: ModelsOutcome,
	log: (line: string) => void,
): Promise<void> {
	if (outcome.kind === "interrupted") {
		const body =
			outcome.saved === null
				? messages.notifications.stoppedBeforeSave
				: messages.notifications.savedBeforeStop(outcome.saved);
		await recordNotification(
			{
				level: "warn",
				title: messages.notifications.modelsInterrupted,
				source: "models",
				body,
			},
			log,
		);
		return;
	}
	await recordNotification(
		{
			level: "success",
			title: messages.notifications.modelsUpdated(outcome.count),
			source: "models",
		},
		log,
	);
}
