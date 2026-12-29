import { useMantineColorScheme } from "@mantine/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import type { ColorMode, ConsoleSettings } from "shared/types";
import { defaultConsoleSettings } from "shared/types";
import {
	clearConsoleReport,
	reportConsoleError,
	reportConsoleErrorOnce,
} from "../code/consoleReport.ts";
import {
	clearNotifications,
	deleteNotification,
	fetchNotifications,
	markNotificationsSeen,
} from "../code/notificationsApi.ts";
import {
	dataServicesReady,
	healthTone,
	isLocalNotification,
	lmStudioUrlKey,
	routeNeedsLmStudio,
	titleBarNotification,
} from "../code/serviceHealth.ts";
import { Console } from "../console/Console.tsx";
import type {
	ConsoleOptions,
	ConsoleStatus,
	ConsoleTheme,
} from "../console/types.ts";
import { useConsoleFeed } from "../hooks/useConsoleFeed.ts";
import { useNotifications } from "../hooks/useNotifications.ts";
import {
	readSavedLmStudioUrl,
	useConfigureHealth,
	useServiceHealth,
} from "../hooks/useServiceHealth.ts";
import { useSettingsStatus } from "../hooks/useSettingsStatus.ts";
import { type Notification, unseenCount } from "../lib/notifications.ts";

export const ConsoleHost = () => {
	const { t } = useTranslation();
	const { pathname } = useLocation();
	const { colorScheme } = useMantineColorScheme();
	const { status } = useSettingsStatus();
	const settings = status?.console ?? defaultConsoleSettings;
	const health = useServiceHealth();
	const settingsProvider = status?.evaluation.providerId ?? "";
	const evaluateProvider = health.evaluateProvider || settingsProvider;
	const askLmStudio = routeNeedsLmStudio(pathname, evaluateProvider);
	const [lmUrl, setLmUrl] = useState(readSavedLmStudioUrl);
	useEffect(() => {
		if (!status) {
			return;
		}
		const url = status.lmStudio.url;
		try {
			if (url) {
				localStorage.setItem(lmStudioUrlKey, url);
			} else {
				localStorage.removeItem(lmStudioUrlKey);
			}
		} catch {
			// The browser can refuse storage. The address in memory still works.
		}
		setLmUrl(url);
	}, [status]);
	useConfigureHealth(askLmStudio, lmUrl);
	const feedOpen = health.checked && dataServicesReady(health.report);
	const hold =
		settings.progressHoldSeconds ?? defaultConsoleSettings.progressHoldSeconds;
	const feed = useConsoleFeed(settings.filter, hold, feedOpen);
	const notes = useNotifications([]);
	const notesRef = useRef(notes);
	notesRef.current = notes;
	const actions = useRef({
		feedOpen,
		markSeen: health.markSeen,
		remove: health.remove,
		clear: health.clear,
		settle: feed.settleHeader,
	});
	actions.current = {
		feedOpen,
		markSeen: health.markSeen,
		remove: health.remove,
		clear: health.clear,
		settle: feed.settleHeader,
	};
	const pending = useRef(0);
	useEffect(() => {
		if (!feedOpen) {
			return;
		}
		let active = true;
		let reported = false;
		const load = (): void => {
			if (pending.current > 0) {
				return;
			}
			void fetchNotifications()
				.then((rows) => {
					if (!active || pending.current > 0) {
						return;
					}
					reported = false;
					clearConsoleReport("notifications");
					notesRef.current.replace(rows);
				})
				.catch((error: unknown) => {
					if (!active || reported) {
						return;
					}
					reported = true;
					reportConsoleErrorOnce("notifications", error);
				});
		};
		load();
		const timer = window.setInterval(load, 3000);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, [feedOpen]);
	const restore = useCallback(() => {
		if (!actions.current.feedOpen) {
			return;
		}
		void fetchNotifications()
			.then((rows) => {
				notesRef.current.replace(rows);
			})
			.catch(() => undefined);
	}, []);
	const onMarkSeen = useCallback(
		(ids?: string[]) => {
			const localIds = ids?.filter((id) => isLocalNotification(id));
			const remoteIds = ids?.filter((id) => !isLocalNotification(id));
			if (!ids || (localIds && localIds.length > 0)) {
				actions.current.markSeen(localIds);
			}
			if (!ids || (remoteIds && remoteIds.length > 0)) {
				notesRef.current.markSeen(remoteIds);
			}
			if (!actions.current.feedOpen) {
				return;
			}
			if (remoteIds && remoteIds.length === 0) {
				return;
			}
			pending.current += 1;
			void markNotificationsSeen(remoteIds)
				.catch((error: unknown) => {
					reportConsoleError(error);
					restore();
				})
				.finally(() => {
					pending.current -= 1;
				});
		},
		[restore],
	);
	const onRemoveNotification = useCallback(
		(id: string) => {
			if (isLocalNotification(id)) {
				actions.current.remove(id);
				return;
			}
			notesRef.current.remove(id);
			if (!actions.current.feedOpen) {
				return;
			}
			pending.current += 1;
			void deleteNotification(id)
				.catch((error: unknown) => {
					reportConsoleError(error);
					restore();
				})
				.finally(() => {
					pending.current -= 1;
				});
		},
		[restore],
	);
	const onClearNotifications = useCallback(() => {
		actions.current.clear();
		notesRef.current.clearAll();
		actions.current.settle();
		if (!actions.current.feedOpen) {
			return;
		}
		pending.current += 1;
		void clearNotifications()
			.catch((error: unknown) => {
				reportConsoleError(error);
				restore();
			})
			.finally(() => {
				pending.current -= 1;
			});
	}, [restore]);
	const merged = useMemo(
		() => mergeNotes(notes.notifications, health.notes),
		[notes.notifications, health.notes],
	);
	const headerNotification = useMemo(
		() => titleBarNotification(merged, health.report, health.checked),
		[merged, health.checked, health.report],
	);
	const options = useMemo(
		() => toOptions(settings, colorScheme),
		[settings, colorScheme],
	);
	const consoleStatus = useMemo((): ConsoleStatus => {
		const tone = displayTone(
			feed.status.tone,
			healthTone(health.report, health.checked),
		);
		return {
			tone,
			word: wordFor(tone, t),
			detail: feed.status.detail,
		};
	}, [feed.status, health.checked, health.report, t]);
	const labels = useMemo(
		() => ({
			label: t("console.label"),
			clear: t("console.clear"),
			clearAll: t("console.clearAll"),
			copy: t("console.copy"),
			copied: t("console.copied"),
			info: t("console.info"),
			errors: t("console.errors"),
			both: t("console.both"),
			filter: t("console.filter"),
			earlier: (count: number) => t("console.earlier", { count }),
			expandBlock: t("console.expandBlock"),
			collapseBlock: t("console.collapseBlock"),
			jumpToLatest: t("console.jumpToLatest"),
			empty: t("console.empty"),
			expand: t("console.expand"),
			collapse: t("console.collapse"),
			clearNeedsSection: t("console.clearNeedsSection"),
			log: t("console.log"),
			notifications: t("console.notifications"),
			channel: t("console.channel"),
			clearNotifications: t("console.clearNotifications"),
			emptyNotifications: t("console.emptyNotifications"),
			deleteNotification: (title: string) =>
				t("console.deleteNotification", { title }),
			unseen: (count: number) =>
				count === 1
					? t("console.unseenOne", { count })
					: t("console.unseen", { count }),
		}),
		[t],
	);

	return (
		<Console
			messages={feed.messages}
			status={consoleStatus}
			options={options}
			labels={labels}
			open={feed.open}
			filter={feed.filter}
			onOpenChange={feed.setOpen}
			onFilterChange={feed.setFilter}
			onClear={feed.clear}
			onClearAll={feed.clearAll}
			onLoadBody={feed.loadBody}
			notifications={merged}
			unseenCount={unseenCount(merged)}
			headerNotification={headerNotification}
			onMarkSeen={onMarkSeen}
			onRemoveNotification={onRemoveNotification}
			onClearNotifications={onClearNotifications}
		/>
	);
};

const mergeNotes = (
	server: Notification[],
	local: Notification[],
): Notification[] => {
	const localIds = new Set(local.map((item) => item.id));
	const rows = server.filter(
		(item) => !localIds.has(item.id) && !isLocalNotification(item.id),
	);
	const merged = [...local, ...rows];
	merged.sort((left, right) => {
		if (left.created === right.created) {
			return left.id < right.id ? 1 : -1;
		}
		return left.created < right.created ? 1 : -1;
	});
	return merged;
};

const toOptions = (
	settings: ConsoleSettings,
	colorScheme: ColorMode,
): ConsoleOptions => ({
	theme: resolveTheme(settings.theme, colorScheme),
	heightPx: settings.heightPx,
	keepLast: settings.keepLast,
	maxLength: settings.maxLength,
	titleLength: settings.titleLength,
	showTimestamps: settings.showTimestamps,
	fontSize: settings.fontSize,
	autoScroll: settings.autoScroll,
	showErrors: settings.showErrors,
	showStacks: settings.showStacks,
	sources: settings.sources,
});

const resolveTheme = (
	theme: ConsoleSettings["theme"],
	colorScheme: ColorMode,
): ConsoleTheme => {
	if (theme === "light" || theme === "dark") {
		return theme;
	}
	if (colorScheme === "auto") {
		return window.matchMedia("(prefers-color-scheme: dark)").matches
			? "dark"
			: "light";
	}
	return colorScheme;
};

const displayTone = (
	jobTone: ConsoleStatus["tone"],
	serviceTone: "ready" | "warn" | "error",
): ConsoleStatus["tone"] => {
	if (jobTone === "busy") {
		return "busy";
	}
	if (serviceTone === "error" || jobTone === "error") {
		return "error";
	}
	if (serviceTone === "warn" || jobTone === "warn") {
		return "warn";
	}
	return "ready";
};

const wordFor = (
	tone: ConsoleStatus["tone"],
	t: (key: string) => string,
): string => {
	if (tone === "busy") {
		return t("console.busy");
	}
	if (tone === "warn") {
		return t("console.warning");
	}
	if (tone === "error") {
		return t("console.error");
	}
	return t("console.ready");
};
