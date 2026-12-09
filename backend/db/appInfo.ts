/**
 * App-level timestamps in the meta collection.
 * last_models_refresh is written only after the model catalog save succeeds.
 */

import { MetaName } from "../../shared/types/meta.js";
import { getDb } from "./connection.js";
import { replaceNamed } from "./documentId.js";
import { collections } from "./setup-indexes.js";

const appInfo = MetaName.AppInfo;

export async function saveModelsRefresh(iso: string): Promise<void> {
	const db = await getDb();
	await replaceNamed(db.collection(collections.meta), appInfo, {
		last_models_refresh: iso,
	});
}

export async function loadModelsRefresh(): Promise<string | null> {
	const db = await getDb();
	const document = await db
		.collection(collections.meta)
		.findOne({ name: appInfo });
	const value = document?.last_models_refresh;
	if (typeof value !== "string" || !value) {
		return null;
	}
	return value;
}
