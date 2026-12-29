/**
 * Persistent console notifications.
 * Reads return the newest rows first. A delete removes the row.
 */

import type { NotificationDocument } from "../../shared/types/notification.js";
import { getDb } from "./connection.js";
import { collections } from "./setup-indexes.js";

export async function insertNotification(
	document: NotificationDocument,
): Promise<void> {
	const db = await getDb();
	await db
		.collection<NotificationDocument>(collections.notifications)
		.insertOne(document);
}

export async function listRecentNotifications(
	limit: number,
): Promise<NotificationDocument[]> {
	const db = await getDb();
	return db
		.collection<NotificationDocument>(collections.notifications)
		.find({})
		.sort({ created: -1, _id: -1 })
		.limit(limit)
		.toArray();
}

export async function markNotificationsSeen(
	ids?: readonly string[],
): Promise<void> {
	if (ids && ids.length === 0) {
		return;
	}
	const filter: Record<string, unknown> = { seen: { $ne: true } };
	if (ids) {
		filter._id = { $in: [...ids] };
	}
	const db = await getDb();
	await db
		.collection<NotificationDocument>(collections.notifications)
		.updateMany(filter, { $set: { seen: true } });
}

export async function deleteNotification(id: string): Promise<boolean> {
	const db = await getDb();
	const result = await db
		.collection<NotificationDocument>(collections.notifications)
		.deleteOne({ _id: id });
	return result.deletedCount === 1;
}

export async function deleteNotifications(
	keep?: readonly string[],
): Promise<void> {
	const db = await getDb();
	const filter = keep && keep.length > 0 ? { _id: { $nin: [...keep] } } : {};
	await db
		.collection<NotificationDocument>(collections.notifications)
		.deleteMany(filter);
}
