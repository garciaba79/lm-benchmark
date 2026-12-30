import { useMantineColorScheme } from "@mantine/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import type { ColorMode, ConsoleSettings } from "shared/types";
import { consoleHeightLimits, defaultConsoleSettings } from "shared/types";
import {
	readCachedConsoleHeight,
	writeCachedConsoleHeight,
} from "../code/consoleCache.ts";
import {
	clearConsoleReport,
	reportConsoleError,
	reportConsoleErrorOnce,
} from "../code/consoleReport.ts";
import { setNotificationReload } from "../code/notificationReload.ts";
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
	lockedMessengerIds,
	routeNeedsLmStudio,
	titleBarNotification,
} from "../code/serviceHealth.ts";
import { saveSettings } from "../code/settingsStatus.ts";
import { Console } from "../console/Console.tsx";
import { clampConsoleHeight, consolePageMax } from "../console/height.ts";
import type {
	ConsoleOptions,
	ConsoleStatus,
	ConsoleTheme,
} from "../console/types.ts";
import { useConsoleFeed } from "../hooks/useConsoleFeed.ts";
import { useMessenger } from "../hooks/useMessenger.ts";
import { useNotifications } from "../hooks/useNotifications.ts";
import { useRunningJob } from "../hooks/useRunningJob.ts";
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
	const savedHeight =
		status?.console.heightPx ??
		readCachedConsoleHeight() ??
		defaultConsoleSettings.heightPx;
	const savedHeightRef = useRef(savedHeight);
	savedHeightRef.current = savedHeight;
	useEffect(() => {
		if (!status) {
			return;
		}
		writeCachedConsoleHeight(status.console.heightPx);
	}, [status]);
	const [pageHeight, setPageHeight] = useState(() => window.innerHeight);
	const [draftHeight, setDraftHeight] = useState<number | null>(null);
	useEffect(() => {
		const onResize = (): void => {
			setPageHeight(window.innerHeight);
		};
		window.addEventListener("resize", onResize);
		return () => {
			window.removeEventListener("resize", onResize);
		};
	}, []);
	const heightMin = consoleHeightLimits.min;
	const heightMax = consolePageMax(pageHeight);
	const displayHeight = clampConsoleHeight(
		draftHeight ?? savedHeight,
		heightMin,
		heightMax,
	);
	const messenger = useMessenger();
	const running = useRunningJob();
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
	const healthReady = health.checked && dataServicesReady(health.report);
	const feedOpen = messenger.on ? healthReady : running;
	const notesOpen = messenger.on && healthReady;
	const hold =
		settings.progressHoldSeconds ?? defaultConsoleSettings.progressHoldSeconds;
	const feed = useConsoleFeed(settings.filter, hold, feedOpen);
	const notes = useNotifications([]);
	const notesRef = useRef(notes);
	notesRef.current = notes;
	const lockedIds = useRef<string[]>([]);
	const actions = useRef({
		notesOpen,
		messengerOn: messenger.on,
		markSeen: health.markSeen,
		remove: health.remove,
		clear: health.clear,
		settle: feed.settleHeader,
	});
	actions.current = {
		notesOpen,
		messengerOn: messenger.on,
		markSeen: health.markSeen,
		remove: health.remove,
		clear: health.clear,
		settle: feed.settleHeader,
	};
	const pending = useRef(0);
	const loadNotes = useCallback(async (): Promise<void> => {
		if (pending.current > 0) {
			return;
		}
		const rows = await fetchNotifications();
		if (pending.current > 0) {
			return;
		}
		clearConsoleReport("notifications");
		notesRef.current.replace(rows);
	}, []);
	useEffect(() => {
		setNotificationReload(loadNotes);
		void loadNotes().catch((error: unknown) => {
			reportConsoleErrorOnce("notifications", error);
		});
		return () => {
			setNotificationReload(null);
		};
	}, [loadNotes]);
	useEffect(() => {
		if (!notesOpen) {
			return;
		}
		let active = true;
		let reported = false;
		const load = (): void => {
			void loadNotes().catch((error: unknown) => {
				if (!active || reported) {
					return;
				}
				reported = true;
				reportConsoleErrorOnce("notifications", error);
			});
		};
		load();
		const timer = window.setInterval(
			load,
			messenger.notificationSeconds * 1000,
		);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, [loadNotes, notesOpen, messenger.notificationSeconds]);
	useEffect(() => {
		if (messenger.on) {
			return;
		}
		void loadNotes().catch(() => undefined);
	}, [loadNotes, messenger.on]);
	const restore = useCallback(() => {
		void loadNotes().catch(() => undefined);
	}, [loadNotes]);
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
			if (!actions.current.messengerOn && lockedIds.current.includes(id)) {
				return;
			}
			if (isLocalNotification(id)) {
				actions.current.remove(id);
				return;
			}
			notesRef.current.remove(id);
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
		const keep = actions.current.messengerOn ? [] : lockedIds.current;
		actions.current.clear();
		notesRef.current.replace(
			notesRef.current.notifications.filter((item) => keep.includes(item.id)),
		);
		actions.current.settle();
		pending.current += 1;
		void clearNotifications(keep)
			.catch((error: unknown) => {
				reportConsoleError(error);
				restore();
			})
			.finally(() => {
				pending.current -= 1;
			});
	}, [restore]);
	const merged = useMemo(() => {
		const rows = mergeNotes(notes.notifications, health.notes);
		if (messenger.on) {
			lockedIds.current = [];
			return rows;
		}
		const locked = lockedMessengerIds(rows);
		lockedIds.current = locked;
		return rows.map((item) => {
			if (!locked.includes(item.id)) {
				return item;
			}
			return { ...item, notDeletable: true };
		});
	}, [notes.notifications, health.notes, messenger.on]);
	const headerNotification = useMemo(
		() =>
			titleBarNotification(merged, health.report, health.checked, messenger.on),
		[merged, health.checked, health.report, messenger.on],
	);
	const options = useMemo(
		() => toOptions(settings, colorScheme, displayHeight),
		[settings, colorScheme, displayHeight],
	);
	const saveHeight = useCallback((heightPx: number) => {
		const next = clampConsoleHeight(
			heightPx,
			consoleHeightLimits.min,
			consoleHeightLimits.max,
		);
		if (next === savedHeightRef.current) {
			setDraftHeight(null);
			return;
		}
		setDraftHeight(next);
		void saveSettings({ console: { heightPx: next } })
			.then(() => {
				setDraftHeight(null);
			})
			.catch((error: unknown) => {
				setDraftHeight(null);
				reportConsoleError(error);
			});
	}, []);
	const onHeightChange = useCallback((heightPx: number) => {
		setDraftHeight(heightPx);
	}, []);
	const onHeightCommit = useCallback(
		(heightPx: number) => {
			saveHeight(heightPx);
		},
		[saveHeight],
	);
	const onHeightReset = useCallback(() => {
		saveHeight(defaultConsoleSettings.heightPx);
	}, [saveHeight]);
	const onHeightCancel = useCallback(() => {
		setDraftHeight(null);
	}, []);
	const consoleStatus = useMemo((): ConsoleStatus => {
		const serviceTone = messenger.on
			? healthTone(health.report, health.checked)
			: "ready";
		const tone = displayTone(feed.status.tone, serviceTone);
		return {
			tone,
			word: wordFor(tone, t),
			detail: feed.status.detail,
		};
	}, [feed.status, health.checked, health.report, messenger.on, t]);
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
			resize: t("console.resize"),
			resetHeight: t("console.resetHeight"),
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
			heightMinPx={heightMin}
			heightMaxPx={heightMax}
			onHeightChange={onHeightChange}
			onHeightCommit={onHeightCommit}
			onHeightReset={onHeightReset}
			onHeightCancel={onHeightCancel}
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
	heightPx: number,
): ConsoleOptions => ({
	theme: resolveTheme(settings.theme, colorScheme),
	heightPx,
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
