/**
 * One persistent console notification. Rows stay until the user deletes them.
 * A dry run does not write a row. A command writes one row for the whole run.
 */

export const notificationLevels = [
	"info",
	"success",
	"warn",
	"error",
	"running",
] as const;

export type NotificationLevel = (typeof notificationLevels)[number];

/** Stored row in the `notifications` collection. */
export interface NotificationDocument {
	_id: string;
	created: string;
	level: NotificationLevel;
	title: string;
	body: string | null;
	source: string | null;
	seen: boolean;
}
