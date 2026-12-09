/**
 * Notification routes. The console does not call these itself.
 * The host fetches the newest rows and sends mark, delete, and clear.
 */

import type { Context, Hono } from "hono";
import type { NotificationDocument } from "../../shared/types/notification.js";
import {
	deleteNotification,
	deleteNotifications,
	listRecentNotifications,
	markNotificationsSeen,
} from "../db/notifications.js";
import { messages } from "../services/messages.js";

const recentLimit = 50;
const maxLimit = 200;

export function registerNotificationRoutes(app: Hono): void {
	app.get("/api/notifications", async (c) => {
		try {
			const limit = readLimit(c.req.query("limit"));
			const rows = await listRecentNotifications(limit);
			return c.json(rows.map(toNotificationRow));
		} catch (error) {
			return storageFailure(c, error);
		}
	});
	app.post("/api/notifications/seen", async (c) => {
		const parsed = await readSeenBody(c);
		if (parsed === null) {
			return c.json({ error: messages.notifications.invalidBody }, 400);
		}
		try {
			await markNotificationsSeen(parsed);
			return c.json({ ok: true });
		} catch (error) {
			return storageFailure(c, error);
		}
	});
	app.post("/api/notifications/clear", async (c) => {
		try {
			await deleteNotifications();
			return c.json({ ok: true });
		} catch (error) {
			return storageFailure(c, error);
		}
	});
	app.delete("/api/notifications/:id", async (c) => {
		try {
			const removed = await deleteNotification(c.req.param("id"));
			if (!removed) {
				return c.json({ error: messages.notifications.notFound }, 404);
			}
			return c.json({ ok: true });
		} catch (error) {
			return storageFailure(c, error);
		}
	});
}

function toNotificationRow(row: NotificationDocument) {
	return {
		id: row._id,
		created: row.created,
		level: row.level,
		title: row.title,
		body: row.body,
		source: row.source,
		seen: row.seen,
	};
}

function readLimit(value: string | undefined): number {
	const parsed = Number(value);
	if (!value || !Number.isInteger(parsed) || parsed < 1) {
		return recentLimit;
	}
	return Math.min(parsed, maxLimit);
}

async function readSeenBody(c: Context): Promise<string[] | undefined | null> {
	const text = await c.req.text();
	if (!text.trim()) {
		return undefined;
	}
	let body: unknown;
	try {
		body = JSON.parse(text);
	} catch {
		return null;
	}
	if (!isRecord(body)) {
		return null;
	}
	if (body.ids === undefined) {
		return undefined;
	}
	if (!Array.isArray(body.ids)) {
		return null;
	}
	const ids: string[] = [];
	for (const id of body.ids) {
		if (typeof id !== "string" || !id.trim()) {
			return null;
		}
		ids.push(id);
	}
	return ids;
}

function storageFailure(c: Context, error: unknown): Response {
	const message = error instanceof Error ? error.message : String(error);
	console.error(message);
	return c.json({ error: messages.notifications.storageUnavailable }, 503);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return !!value && typeof value === "object" && !Array.isArray(value);
}
