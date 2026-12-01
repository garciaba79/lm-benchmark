/**
 * Storage used by the services.
 *
 * The file implementations stay in backend/services/storage. These functions
 * are the MongoDB implementations the services call.
 */

import type { JobStore } from "../services/process/job.js";
import type { ActiveModelsStorage } from "../services/storage/activeModels.js";
import type { EvaluationStorage } from "../services/storage/evaluationFiles.js";
import type { HelperInfoStorage } from "../services/storage/helperInfo.js";
import type { RunStorage } from "../services/storage/runFiles.js";
import type { ScenarioStorage } from "../services/storage/scenarioFiles.js";
import { mongoEvaluationStorage } from "./evaluationStorage.js";
import { mongoHelperStorage } from "./helperStorage.js";
import { mongoJobs } from "./jobs.js";
import { loadModelDocuments, saveActiveModels } from "./modelsStorage.js";
import { mongoRunStorage } from "./runStorage.js";
import { mongoScenarioStorage } from "./scenarioStorage.js";

const mongoActiveModels: ActiveModelsStorage = {
	load(scope) {
		return loadModelDocuments(scope);
	},
	save(models) {
		return saveActiveModels(models);
	},
};

export function modelsStorage(): ActiveModelsStorage {
	return mongoActiveModels;
}

export function scenarioStore(): ScenarioStorage {
	return mongoScenarioStorage;
}

export function helperStore(): HelperInfoStorage {
	return mongoHelperStorage;
}

export function runStore(): RunStorage {
	return mongoRunStorage;
}

export function evaluationStore(): EvaluationStorage {
	return mongoEvaluationStorage;
}

export function jobStore(): JobStore {
	return mongoJobs;
}
