/**
 * Notification HTTP calls. The pure helpers shape the rows after this returns.
 */

import { type Notification, toNotification } from "../lib/notifications.ts";
import { messengerNoteRank } from "./serviceHealth.ts";

const limit = 50;

export const fetchNotifications = async (): Promise<Notification[]> => {
	const response = await fetch(`/api/notifications?limit=${limit}`);
	if (!response.ok) {
		throw new Error("notification list request failed");
	}
	const body: unknown = await response.json();
	if (!Array.isArray(body)) {
		return [];
	}
	const rows: Notification[] = [];
	for (const item of body) {
		if (!item || typeof item !== "object" || Array.isArray(item)) {
			continue;
		}
		rows.push(withMessengerRank(toNotification(item)));
	}
	return rows;
};

export const postNotification = async (draft: {
	level: Notification["level"];
	title: string;
	source: string;
}): Promise<Notification> => {
	const response = await fetch("/api/notifications", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(draft),
	});
	if (!response.ok) {
		throw new Error("notification write request failed");
	}
	const body: unknown = await response.json();
	if (!body || typeof body !== "object" || Array.isArray(body)) {
		throw new Error("notification write request failed");
	}
	return withMessengerRank(toNotification(body));
};

export const markNotificationsSeen = async (ids?: string[]): Promise<void> => {
	const response = await fetch("/api/notifications/seen", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(ids ? { ids } : {}),
	});
	if (!response.ok) {
		throw new Error("notification seen request failed");
	}
};

export const deleteNotification = async (id: string): Promise<void> => {
	const response = await fetch(`/api/notifications/${encodeURIComponent(id)}`, {
		method: "DELETE",
	});
	if (!response.ok) {
		throw new Error("notification delete request failed");
	}
};

export const clearNotifications = async (keep?: string[]): Promise<void> => {
	const response = await fetch("/api/notifications/clear", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(keep && keep.length > 0 ? { keep } : {}),
	});
	if (!response.ok) {
		throw new Error("notification clear request failed");
	}
};

const withMessengerRank = (note: Notification): Notification => {
	const rank = messengerNoteRank(note.title);
	if (rank === 0) {
		return note;
	}
	return { ...note, rank };
};
