import { useMantineColorScheme } from "@mantine/core";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ColorMode, ConsoleSettings } from "shared/types";
import { defaultConsoleSettings } from "shared/types";
import { Console } from "../console/Console.tsx";
import type {
	ConsoleOptions,
	ConsoleStatus,
	ConsoleTheme,
} from "../console/types.ts";
import { useConsoleFeed } from "../hooks/useConsoleFeed.ts";
import { useSettingsStatus } from "../hooks/useSettingsStatus.ts";

export const ConsoleHost = () => {
	const { t } = useTranslation();
	const { colorScheme } = useMantineColorScheme();
	const { status } = useSettingsStatus();
	const settings = status?.console ?? defaultConsoleSettings;
	const feed = useConsoleFeed(settings.filter);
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
