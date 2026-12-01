/**
 * Current version of a dated document.
 *
 * Results, evaluations, scenarios, scores, and stats keep every dated
 * copy. The newest parsed date is the copy readers use. A service write
 * that is not itself a new dated version updates that newest copy and
 * leaves the older copies in place.
 */

import type { Collection, Document, Filter, OptionalId, WithId } from "mongodb";
import { pickNewest, versionMillis } from "../services/import/dates.js";

export {
	pickNewest,
	pickNewestBy,
	versionMillis,
} from "../services/import/dates.js";

export async function findNewest<T extends Document>(
	collection: Collection<T>,
	filter: Filter<T>,
): Promise<WithId<T> | null> {
	const documents = await collection.find(filter).toArray();
	return pickNewest(documents);
}

export async function replaceNewest(
	collection: Collection,
	filter: Filter<Document>,
	replacement: OptionalId<Document>,
): Promise<void> {
	const current = await findNewest(collection, filter);
	if (current?._id) {
		await collection.replaceOne({ _id: current._id }, replacement);
		return;
	}
	await collection.insertOne(replacement);
}

export async function updateNewest(
	collection: Collection,
	filter: Filter<Document>,
	set: Record<string, unknown>,
): Promise<void> {
	const current = await findNewest(collection, filter);
	if (current?._id) {
		await collection.updateOne({ _id: current._id }, { $set: set });
		return;
	}
	await collection.insertOne({ ...plainFilter(filter), ...set });
}

export function newestMillis(document: Record<string, unknown>): number {
	return versionMillis(document);
}

function plainFilter(filter: Filter<Document>): Record<string, unknown> {
	const copy: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(filter)) {
		if (!key.startsWith("$")) {
			copy[key] = value;
		}
	}
	return copy;
}
