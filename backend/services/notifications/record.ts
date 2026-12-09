/**
 * One insert after a real command finishes, is interrupted, or fails.
 * Callers on a dry-run path must not call this. A failed insert is logged
 * and does not fail the command.
 */

import type { NotificationLevel } from "../../../shared/types/notification.js";
import { documentId } from "../../db/documentId.js";
import { insertNotification } from "../../db/notifications.js";
import { messages } from "../messages.js";
import { errorText } from "../utils.js";

export type NotificationDraft = {
	level: NotificationLevel;
	title: string;
	body?: string | null;
	source?: string | null;
};

export async function recordNotification(
	draft: NotificationDraft,
	log?: (line: string) => void,
): Promise<void> {
	const body = draft.body?.trim() ? draft.body.trim() : null;
	const source = draft.source?.trim() ? draft.source.trim() : null;
	try {
		await insertNotification({
			_id: documentId(),
			created: new Date().toISOString(),
			level: draft.level,
			title: draft.title,
			body,
			source,
			seen: false,
		});
	} catch (error) {
		const line = messages.notifications.recordFailed(errorText(error));
		if (log) {
			log(line);
			return;
		}
		console.error(line);
	}
}

export function notificationDetail(
	scenario: string | null,
	text: string,
): string {
	if (!scenario) {
		return text;
	}
	return `${scenario}. ${text}`;
}
