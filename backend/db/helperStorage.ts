/**
 * Helper summaries in MongoDB.
 *
 * The catalog summary is the meta document scenarios_helper. A scenario
 * summary is helper_summary on the newest scenario document. Older dated
 * copies stay in place. infoMarkdown renders the text. A blank summary
 * writes nothing. A missing summary is missing.
 */

import type { HelperInfo } from "../services/infoView.js";
import { getDb } from "./connection.js";
import { findNewest, updateNewest } from "./current.js";
import { collections } from "./setup-indexes.js";
import { scenarioLabels } from "./snapshot.js";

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
		const document = await findNewest(db.collection(collections.scenarios), {
			scenario: scenarioId,
		});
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
		await updateNewest(
			db.collection(collections.scenarios),
			{ scenario: scenarioId },
			{
				scenario: scenarioId,
				helper_summary: summary,
				...scenarioLabels(scenarioId),
			},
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
