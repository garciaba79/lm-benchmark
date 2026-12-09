import type { ModelView } from "shared/types";

export const formatParamsTable = (
	params: string | null,
	estimate: number | null,
): string => {
	if (params) {
		return params;
	}
	if (estimate === null || !Number.isFinite(estimate)) {
		return "";
	}
	if (estimate > 0 && estimate < 1) {
		return `${trimNumber(estimate * 1000)}M`;
	}
	return `${trimNumber(estimate)}B`;
};

export const formatParamsLong = (
	params: string | null,
	estimate: number | null,
): string => {
	if (params) {
		const expanded = expandParams(params);
		if (expanded) {
			return expanded;
		}
		return params;
	}
	if (estimate === null || !Number.isFinite(estimate)) {
		return "";
	}
	if (estimate > 0 && estimate < 1) {
		return `${trimNumber(estimate * 1000)} Million`;
	}
	return `${trimNumber(estimate)} Billion`;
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

export const modelSearchText = (
	model: ModelView,
	showKeys: boolean,
): string => {
	const parts = [
		model.displayName ?? "",
		model.architecture ?? "",
		formatParamsTable(model.params, model.paramEstimate),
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

const expandParams = (params: string): string | null => {
	const match = /^([\d.]+)\s*([bBmM])$/.exec(params.trim());
	if (!match?.[1] || !match[2]) {
		return null;
	}
	const unit = match[2].toLowerCase() === "m" ? "Million" : "Billion";
	return `${match[1]} ${unit}`;
};

const trimNumber = (value: number): string => {
	const rounded = Math.round(value * 100) / 100;
	return String(rounded);
};
