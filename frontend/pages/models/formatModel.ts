import type { ModelView } from "shared/types";

export const formatParamsTable = (params: string | null): string => {
	return params ?? "";
};

export const formatSize = (sizeGb: number | null): string => {
	if (sizeGb === null || !Number.isFinite(sizeGb)) {
		return "";
	}
	if (sizeGb >= 1) {
		return `${sizeGb.toFixed(2)} GB`;
	}
	return `${(sizeGb * 1024).toFixed(2)} MB`;
};

export const formatParamsTotal = (count: number | null): string => {
	if (count === null || !Number.isFinite(count) || count <= 0) {
		return "";
	}
	if (count >= 1_000_000_000) {
		return `${trimNumber(count / 1_000_000_000)}B`;
	}
	if (count >= 1_000_000) {
		return `${trimNumber(count / 1_000_000)}M`;
	}
	if (count >= 1_000) {
		return `${trimNumber(count / 1_000)}K`;
	}
	return String(Math.round(count));
};

export const modelSortColumns = [
	"name",
	"architecture",
	"params",
	"total",
	"quant",
	"size",
	"publisher",
	"active",
] as const;

export type ModelSortColumn = (typeof modelSortColumns)[number];

export const isModelSortColumn = (value: unknown): value is ModelSortColumn => {
	return modelSortColumns.some((column) => column === value);
};

const displayName = (model: ModelView): string => {
	return model.displayName || model.key;
};

const compareText = (left: string, right: string): number => {
	return left.localeCompare(right);
};

const compareNumber = (left: number | null, right: number | null): number => {
	const leftValue = left ?? Number.NEGATIVE_INFINITY;
	const rightValue = right ?? Number.NEGATIVE_INFINITY;
	if (leftValue === rightValue) {
		return 0;
	}
	if (leftValue < rightValue) {
		return -1;
	}
	return 1;
};

const compareModels = (
	left: ModelView,
	right: ModelView,
	column: ModelSortColumn,
): number => {
	if (column === "params" || column === "total") {
		return compareNumber(left.paramsNumber, right.paramsNumber);
	}
	if (column === "size") {
		return compareNumber(left.sizeGb, right.sizeGb);
	}
	if (column === "active") {
		return compareNumber(left.active ? 1 : 0, right.active ? 1 : 0);
	}
	if (column === "name") {
		return compareText(displayName(left), displayName(right));
	}
	if (column === "architecture") {
		return compareText(left.architecture ?? "", right.architecture ?? "");
	}
	if (column === "quant") {
		return compareText(left.quant ?? "", right.quant ?? "");
	}
	return compareText(left.publisher ?? "", right.publisher ?? "");
};

export const sortModelRows = (
	models: readonly ModelView[],
	column: ModelSortColumn,
	ascending: boolean,
): ModelView[] => {
	const sorted = [...models];
	sorted.sort((left, right) => {
		const compared = compareModels(left, right, column);
		const directed = ascending ? compared : -compared;
		if (directed !== 0) {
			return directed;
		}
		if (column === "params" || column === "total") {
			const byFile = compareNumber(right.sizeGb, left.sizeGb);
			if (byFile !== 0) {
				return byFile;
			}
		}
		const byName = compareText(displayName(left), displayName(right));
		if (byName !== 0) {
			return byName;
		}
		return left.key.localeCompare(right.key);
	});
	return sorted;
};

export const modelSearchText = (
	model: ModelView,
	showKeys: boolean,
): string => {
	const parts = [
		model.displayName ?? "",
		model.architecture ?? "",
		formatParamsTable(model.params),
		formatParamsTotal(model.paramsNumber),
		model.quant ?? "",
		formatSize(model.sizeGb),
		model.publisher ?? "",
	];
	if (showKeys) {
		parts.push(model.key);
	}
	return parts.join(" ").toLowerCase();
};

export type RefreshAge =
	| { kind: "never" }
	| { kind: "justNow" }
	| {
			kind: "minute" | "minutes" | "hour" | "hours" | "day" | "days";
			count: number;
	  };

export const refreshAge = (iso: string | null, now: number): RefreshAge => {
	if (!iso) {
		return { kind: "never" };
	}
	const then = Date.parse(iso);
	if (!Number.isFinite(then)) {
		return { kind: "never" };
	}
	const seconds = Math.max(0, Math.round((now - then) / 1000));
	if (seconds < 60) {
		return { kind: "justNow" };
	}
	const minutes = Math.round(seconds / 60);
	if (minutes < 60) {
		return { kind: minutes === 1 ? "minute" : "minutes", count: minutes };
	}
	const hours = Math.round(minutes / 60);
	if (hours < 24) {
		return { kind: hours === 1 ? "hour" : "hours", count: hours };
	}
	const days = Math.max(1, Math.round(hours / 24));
	return { kind: days === 1 ? "day" : "days", count: days };
};

const trimNumber = (value: number): string => {
	const rounded = Math.round(value * 100) / 100;
	return String(rounded);
};
