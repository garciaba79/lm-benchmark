import { jobStore, modelsStorage } from "../../db/store.js";
import { config } from "../config.js";
import { messages } from "../messages.js";
import { type JobHandle, JobType, startJob } from "../process/job.js";
import { activateSettings } from "../settings/runtime.js";
import { errorText } from "../utils.js";
import { buildActiveModels } from "./catalog.js";
import { fetchLmModels } from "./fetchModels.js";
import type { RawModel } from "./types.js";

export type ModelsOptions = {
	dryRun?: boolean;
};

export function run(options: ModelsOptions = {}): JobHandle {
	return startJob(
		async (log) => {
			const settings = await activateSettings();
			const url = `${settings.lmStudio.baseUrl}/api/v1/models`;
			if (options.dryRun) {
				log(messages.models.dryRun(url));
				return;
			}
			log(messages.models.fetching(url));
			let raw: RawModel[];
			try {
				raw = await fetchLmModels(url, settings.lmStudio.apiToken);
			} catch (error) {
				log(messages.models.fetchFailed(errorText(error)));
				throw error;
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
			} catch (error) {
				log(messages.models.saveFailed(errorText(error)));
				throw error;
			}
			log(messages.models.wrote(models.length));
			log(messages.models.replaced);
			log(messages.models.handEdits);
		},
		{
			type: JobType.Models,
			jobs: jobStore(),
			dryRun: options.dryRun === true,
		},
	);
}
