/**
 * Notification HTTP calls. The pure helpers shape the rows after this returns.
 */

import { type Notification, toNotification } from "../lib/notifications.ts";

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
		rows.push(toNotification(item));
	}
	return rows;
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

export const clearNotifications = async (): Promise<void> => {
	const response = await fetch("/api/notifications/clear", { method: "POST" });
	if (!response.ok) {
		throw new Error("notification clear request failed");
	}
};
