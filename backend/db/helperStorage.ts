/**
 * Helper summaries in MongoDB.
 *
 * The catalog summary is the meta document scenarios_helper. A scenario
 * summary is helper_summary on the newest scenario document. Older dated
 * copies stay in place. infoMarkdown renders the text. A blank summary
 * writes nothing. A missing summary is missing.
 */

import { MetaName } from "../../shared/types/meta.js";
import type { HelperInfo } from "../services/infoView.js";
import { getDb } from "./connection.js";
import { findNewest, updateNewest } from "./current.js";
import { replaceNamed } from "./documentId.js";
import { liveFilter } from "./scenarioDeletion.js";
import { collections } from "./setup-indexes.js";
import { scenarioLabels } from "./snapshot.js";

const catalogHelper = MetaName.ScenariosHelper;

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
		await replaceNamed(db.collection(collections.meta), catalogHelper, {
			helper_summary: summary,
		});
		return "scenarios helper";
	},
	async loadScenario(scenarioId: string): Promise<HelperInfo | null> {
		const db = await getDb();
		const document = await findNewest(
			db.collection(collections.scenarios),
			liveFilter({ scenario: scenarioId }),
		);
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
