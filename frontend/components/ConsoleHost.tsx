import { useMantineColorScheme } from "@mantine/core";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import type { ColorMode, ConsoleSettings } from "shared/types";
import { defaultConsoleSettings } from "shared/types";
import { reportConsoleError } from "../code/consoleReport.ts";
import {
	clearNotifications,
	deleteNotification,
	fetchNotifications,
	markNotificationsSeen,
} from "../code/notificationsApi.ts";
import { Console } from "../console/Console.tsx";
import type {
	ConsoleOptions,
	ConsoleStatus,
	ConsoleTheme,
} from "../console/types.ts";
import { useConsoleFeed } from "../hooks/useConsoleFeed.ts";
import { useNotifications } from "../hooks/useNotifications.ts";
import { useSettingsStatus } from "../hooks/useSettingsStatus.ts";

export const ConsoleHost = () => {
	const { t } = useTranslation();
	const { colorScheme } = useMantineColorScheme();
	const { status } = useSettingsStatus();
	const settings = status?.console ?? defaultConsoleSettings;
	const feed = useConsoleFeed(settings.filter);
	const notes = useNotifications([]);
	const notesRef = useRef(notes);
	notesRef.current = notes;
	const pending = useRef(0);
	useEffect(() => {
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
					notesRef.current.replace(rows);
				})
				.catch((error: unknown) => {
					if (!active || reported) {
						return;
					}
					reported = true;
					reportConsoleError(error);
				});
		};
		load();
		const timer = window.setInterval(load, 3000);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, []);
	const restore = useCallback(() => {
		void fetchNotifications()
			.then((rows) => {
				notesRef.current.replace(rows);
			})
			.catch(() => undefined);
	}, []);
	const onMarkSeen = useCallback(
		(ids?: string[]) => {
			notesRef.current.markSeen(ids);
			pending.current += 1;
			void markNotificationsSeen(ids)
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
		notesRef.current.clearAll();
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
	const options = useMemo(
		() => toOptions(settings, colorScheme),
		[settings, colorScheme],
	);
	const consoleStatus = useMemo(
		(): ConsoleStatus => ({
			tone: feed.status.tone,
			word: wordFor(feed.status.tone, t),
			detail: feed.status.detail,
		}),
		[feed.status, t],
	);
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
			notifications={notes.notifications}
			unseenCount={notes.unseenCount}
			onMarkSeen={onMarkSeen}
			onRemoveNotification={onRemoveNotification}
			onClearNotifications={onClearNotifications}
		/>
	);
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
