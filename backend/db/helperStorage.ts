/**
 * Helper summaries in MongoDB.
 *
 * The catalog summary is the meta document scenarios_helper. A scenario
 * summary is helper_summary on that scenario document. infoMarkdown renders
 * the text. A blank summary writes nothing.
 */

import type { HelperInfo } from "../services/infoView.js";
import { getDb } from "./connection.js";
import { collections } from "./setup-indexes.js";

const catalogHelper = "scenarios_helper";

export const mongoHelperStorage = {
	async loadScenarios(): Promise<HelperInfo | null> {
		const db = await getDb();
		const document = await db
			.collection(collections.meta)
			.findOne({ name: catalogHelper });
		return helperFrom(document?.helper_summary);
	},
	async saveScenarios(info: HelperInfo): Promise<string | null> {
		const summary = info.helper_summary.trim();
		if (!summary) {
			return null;
		}
		const db = await getDb();
		await db
			.collection(collections.meta)
			.replaceOne(
				{ name: catalogHelper },
				{ name: catalogHelper, helper_summary: summary },
				{ upsert: true },
			);
		return "scenarios helper";
	},
	async loadScenario(scenarioId: string): Promise<HelperInfo | null> {
		const db = await getDb();
		const document = await db
			.collection(collections.scenarios)
			.findOne({ scenario: scenarioId }, { projection: { helper_summary: 1 } });
		return helperFrom(document?.helper_summary);
	},
	async saveScenario(
		scenarioId: string,
		info: HelperInfo,
	): Promise<string | null> {
		const summary = info.helper_summary.trim();
		if (!summary) {
			return null;
		}
		const db = await getDb();
		await db
			.collection(collections.scenarios)
			.updateOne(
				{ scenario: scenarioId },
				{ $set: { scenario: scenarioId, helper_summary: summary } },
				{ upsert: true },
			);
		return `scenario ${scenarioId} helper`;
	},
};

function helperFrom(value: unknown): HelperInfo | null {
	if (typeof value !== "string") {
		return null;
	}
	return { helper_summary: value };
}
