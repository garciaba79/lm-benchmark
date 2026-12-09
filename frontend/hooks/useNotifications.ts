/**
 * In-memory notification list. It does not fetch or save.
 * The host updates its store, then calls these functions.
 */

import { useCallback, useState } from "react";
import {
	appendNotification,
	clearAll,
	markSeen,
	type Notification,
	removeNotification,
	unseenCount,
} from "../lib/notifications.ts";

export const useNotifications = (initial: Notification[]) => {
	const [notifications, setNotifications] = useState(initial);

	const markSeenRows = useCallback((ids?: string[]) => {
		setNotifications((current) => markSeen(current, ids));
	}, []);

	const remove = useCallback((id: string) => {
		setNotifications((current) => removeNotification(current, id));
	}, []);

	const clear = useCallback(() => {
		setNotifications((current) => clearAll(current));
	}, []);

	const append = useCallback((notification: Notification) => {
		setNotifications((current) => appendNotification(current, notification));
	}, []);

	const replace = useCallback((next: Notification[]) => {
		setNotifications(next);
	}, []);

	return {
		notifications,
		unseenCount: unseenCount(notifications),
		markSeen: markSeenRows,
		remove,
		clearAll: clear,
		append,
		replace,
	};
};
