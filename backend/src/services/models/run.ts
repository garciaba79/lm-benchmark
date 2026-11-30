import { config } from "../config.js";
import { lmStudioBaseUrl } from "../lmStudioUrl.js";
import { messages } from "../messages.js";
import { type JobHandle, startJob } from "../process/job.js";
import { fileActiveModels } from "../storage/activeModels.js";
import { errorText } from "../utils.js";
import { buildActiveModels } from "./catalog.js";
import { fetchLmModels } from "./fetchModels.js";
import type { RawModel } from "./types.js";

export type ModelsOptions = {
	dryRun?: boolean;
};

export function run(options: ModelsOptions = {}): JobHandle {
	return startJob(async (log) => {
		const url = `${lmStudioBaseUrl()}/api/v1/models`;
		if (options.dryRun) {
			log(messages.models.dryRun(url));
			return;
		}
		log(messages.models.fetching(url));
		let raw: RawModel[];
		try {
			raw = await fetchLmModels(url);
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
			fileActiveModels.save(models);
		} catch (error) {
			log(messages.models.saveFailed(errorText(error)));
			throw error;
		}
		log(messages.models.wrote(models.length, config.paths.modelsPath));
		log(messages.models.replaced);
		log(messages.models.handEdits);
	});
}
