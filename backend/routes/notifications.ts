/**
 * Notification routes. The console does not call these itself.
 * The host fetches the newest rows and sends mark, delete, and clear.
 */

import type { Context, Hono } from "hono";
import type {
	NotificationDocument,
	NotificationLevel,
} from "../../shared/types/notification.js";
import { notificationLevels } from "../../shared/types/notification.js";
import {
	deleteNotification,
	deleteNotifications,
	listRecentNotifications,
	markNotificationsSeen,
} from "../db/notifications.js";
import { messages } from "../services/messages.js";
import {
	type NotificationDraft,
	recordNotification,
} from "../services/notifications/record.js";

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
	app.post("/api/notifications", async (c) => {
		let body: unknown;
		try {
			body = await c.req.json();
		} catch {
			return c.json({ error: messages.notifications.invalidBody }, 400);
		}
		const draft = readDraft(body);
		if (!draft) {
			return c.json({ error: messages.notifications.invalidBody }, 400);
		}
		try {
			await recordNotification(draft);
			return c.json({ ok: true });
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

function readDraft(body: unknown): NotificationDraft | null {
	if (!body || typeof body !== "object" || Array.isArray(body)) {
		return null;
	}
	const record = body as {
		level?: unknown;
		title?: unknown;
		body?: unknown;
		source?: unknown;
	};
	if (typeof record.title !== "string" || !record.title.trim()) {
		return null;
	}
	if (!notificationLevels.includes(record.level as NotificationLevel)) {
		return null;
	}
	return {
		level: record.level as NotificationLevel,
		title: record.title.trim(),
		body: typeof record.body === "string" ? record.body : null,
		source: typeof record.source === "string" ? record.source : "frontend",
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
