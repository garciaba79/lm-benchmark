/**
 * Document ids are UUIDs stored in MongoDB `_id`.
 *
 * A new insert sets `_id` with crypto.randomUUID(). A replace of the same
 * document keeps the `_id` it already has. The browser does not assign ids.
 */

import type { Collection, Document } from "mongodb";

type StringIdDocument = { _id: string; [key: string]: unknown };

function writable(
	collection: Collection<Document>,
): Collection<StringIdDocument> {
	return collection as unknown as Collection<StringIdDocument>;
}

export function documentId(): string {
	return crypto.randomUUID();
}

export function withDocumentId<T extends object>(
	document: T,
): T & { _id: string } {
	const current = { ...document } as T & { _id?: unknown; id?: unknown };
	delete current.id;
	if (typeof current._id === "string" && current._id) {
		return current as T & { _id: string };
	}
	return { ...current, _id: documentId() };
}

export async function insertNewDocument(
	collection: Collection<Document>,
	document: object,
): Promise<void> {
	await writable(collection).insertOne(withDocumentId(document));
}

export async function replaceNamed(
	collection: Collection<Document>,
	name: string,
	body: Record<string, unknown>,
): Promise<void> {
	const current = await collection.findOne({ name });
	if (current?._id) {
		const next: StringIdDocument = {
			...body,
			name,
			_id: current._id as unknown as string,
		};
		delete next.id;
		await writable(collection).replaceOne({ _id: next._id }, next);
		return;
	}
	await insertNewDocument(collection, { ...body, name });
}
