/**
 * The settings collection holds one document named "app".
 */

import type { AppSettingsDocument } from "../../../shared/types/appSettings.js";
import { settingsDocumentName } from "../../../shared/types/appSettings.js";
import {
	parseStoredSettings,
	seedSettings,
} from "../../services/settings/document.js";
import { getDb } from "../connection.js";
import { replaceNamed } from "../documentId.js";
import { collections } from "../setup-indexes.js";

export async function ensureSettingsDocument(): Promise<AppSettingsDocument> {
	const db = await getDb();
	const collection = db.collection(collections.settings);
	const current = await collection.findOne({ name: settingsDocumentName });
	if (current) {
		return parseStoredSettings(current);
	}
	const seed = seedSettings();
	await replaceNamed(
		collection,
		settingsDocumentName,
		seed as unknown as Record<string, unknown>,
	);
	const created = await collection.findOne({ name: settingsDocumentName });
	if (!created) {
		throw new Error("The settings document was not stored.");
	}
	return parseStoredSettings(created);
}

export async function saveSettingsDocument(
	document: AppSettingsDocument,
): Promise<void> {
	const db = await getDb();
	const { _id: _ignored, ...body } = document;
	await replaceNamed(
		db.collection(collections.settings),
		settingsDocumentName,
		body as unknown as Record<string, unknown>,
	);
}
