import type { TFunction } from "i18next";
import type { BenchmarkMode } from "./benchmarkState.ts";

export const selectionLabel = (
	scenarioCount: number,
	modelCount: number,
	mode: BenchmarkMode,
	t: TFunction,
): string => {
	const scenarios = countLabel(
		scenarioCount,
		t("pages.benchmark.allScenarios"),
		t("pages.benchmark.oneScenario"),
		t("pages.benchmark.manyScenarios", { count: scenarioCount }),
	);
	const models = countLabel(
		modelCount,
		t("pages.benchmark.allModels"),
		t("pages.benchmark.oneModel"),
		t("pages.benchmark.manyModels", { count: modelCount }),
	);
	const note =
		mode === "update"
			? t("pages.benchmark.updateNote")
			: t("pages.benchmark.refreshNote");
	return t("pages.benchmark.selected", { scenarios, models, note });
};

export const formatLastRun = (
	value: string | null,
	now: number,
	t: TFunction,
): string => {
	if (!value) {
		return t("pages.benchmark.noLastRun");
	}
	const then = Date.parse(value);
	if (!Number.isFinite(then)) {
		return value;
	}
	const elapsed = now - then;
	if (elapsed < 60_000) {
		return t("pages.benchmark.justNow");
	}
	const minutes = Math.floor(elapsed / 60_000);
	if (minutes < 60) {
		const key =
			minutes === 1 ? "pages.benchmark.minute" : "pages.benchmark.minutes";
		return t(key, { count: minutes });
	}
	const hours = Math.floor(minutes / 60);
	if (hours < 48) {
		const key = hours === 1 ? "pages.benchmark.hour" : "pages.benchmark.hours";
		return t(key, { count: hours });
	}
	const days = Math.floor(hours / 24);
	const key = days === 1 ? "pages.benchmark.day" : "pages.benchmark.days";
	return t(key, { count: days });
};

const countLabel = (
	count: number,
	all: string,
	one: string,
	many: string,
): string => {
	if (count === 0) {
		return all;
	}
	if (count === 1) {
		return one;
	}
	return many;
};

export const sameIds = (
	left: readonly string[],
	right: readonly string[],
): boolean => {
	if (left.length !== right.length) {
		return false;
	}
	for (let index = 0; index < left.length; index += 1) {
		if (left[index] !== right[index]) {
			return false;
		}
	}
	return true;
};

export const toggleId = (ids: readonly string[], id: string): string[] => {
	if (ids.includes(id)) {
		return ids.filter((item) => item !== id);
	}
	return [...ids, id];
};

export const addVisible = (
	ids: readonly string[],
	visible: readonly string[],
): string[] => {
	const next = [...ids];
	for (const id of visible) {
		if (!next.includes(id)) {
			next.push(id);
		}
	}
	return next;
};

export const removeVisible = (
	ids: readonly string[],
	visible: readonly string[],
): string[] => {
	const hidden = new Set(visible);
	return ids.filter((id) => !hidden.has(id));
};
