/**
 * Pure notification helpers. No React, no database, no application types.
 * The list the console receives is newest first.
 */

export const notificationLevels = [
	"info",
	"success",
	"warn",
	"error",
	"running",
] as const;

export type NotificationLevel = (typeof notificationLevels)[number];

export type Notification = {
	id: string;
	created: string;
	level: NotificationLevel;
	title: string;
	body?: string;
	source?: string;
	seen: boolean;
	rank: number;
	notDeletable?: boolean;
};

export const toNotification = (raw: object): Notification => {
	const row = raw as Record<string, unknown>;
	const created =
		typeof row.created === "string" && row.created
			? row.created
			: new Date(0).toISOString();
	const title = typeof row.title === "string" ? row.title : "";
	const id = readId(row, created, title);
	const level = readLevel(row.level);
	const body = readOptional(row.body);
	const source = readOptional(row.source);
	const seen = row.seen === true;
	const rank = readRank(row.rank);
	return { id, created, level, title, body, source, seen, rank };
};

export const unseenCount = (notifications: Notification[]): number => {
	let count = 0;
	for (const item of notifications) {
		if (!item.seen) {
			count += 1;
		}
	}
	return count;
};

export const markSeen = (
	notifications: Notification[],
	ids?: string[],
): Notification[] => {
	const chosen = ids ? new Set(ids) : null;
	return notifications.map((item) => {
		if (item.seen) {
			return item;
		}
		if (chosen && !chosen.has(item.id)) {
			return item;
		}
		return { ...item, seen: true };
	});
};

export const removeNotification = (
	notifications: Notification[],
	id: string,
): Notification[] => notifications.filter((item) => item.id !== id);

export const clearAll = (_notifications: Notification[]): Notification[] => [];

export const filterByLevel = (
	notifications: Notification[],
	levels: string[],
): Notification[] => {
	const allowed = new Set(levels);
	return notifications.filter((item) => allowed.has(item.level));
};

export const appendNotification = (
	notifications: Notification[],
	notification: Notification,
): Notification[] => {
	const rest = notifications.filter((item) => item.id !== notification.id);
	return [notification, ...rest];
};

export const relativeTime = (created: string, now = Date.now()): string => {
	const parsed = Date.parse(created);
	if (Number.isNaN(parsed)) {
		return "";
	}
	const seconds = Math.max(0, Math.floor((now - parsed) / 1000));
	if (seconds < 45) {
		return "just now";
	}
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) {
		return `${minutes}m ago`;
	}
	const hours = Math.floor(minutes / 60);
	if (hours < 24) {
		return `${hours}h ago`;
	}
	const days = Math.floor(hours / 24);
	if (days < 7) {
		return `${days}d ago`;
	}
	return new Date(parsed).toLocaleDateString();
};

const readId = (
	row: Record<string, unknown>,
	created: string,
	title: string,
): string => {
	if (typeof row.id === "string" && row.id) {
		return row.id;
	}
	if (typeof row._id === "string" && row._id) {
		return row._id;
	}
	return `${created}:${title}`;
};

const readLevel = (value: unknown): NotificationLevel => {
	if (
		value === "info" ||
		value === "success" ||
		value === "warn" ||
		value === "error" ||
		value === "running"
	) {
		return value;
	}
	return "info";
};

const readOptional = (value: unknown): string | undefined => {
	if (typeof value !== "string") {
		return undefined;
	}
	const text = value.trim();
	if (!text) {
		return undefined;
	}
	return text;
};

const readRank = (value: unknown): number => {
	if (typeof value === "number" && Number.isFinite(value)) {
		return value;
	}
	return 0;
};
