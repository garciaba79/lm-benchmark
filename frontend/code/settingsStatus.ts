import type { SettingsPresence, SettingsStatus } from "shared/types";

export const loadSettingsStatus = async (): Promise<SettingsStatus> => {
	const response = await fetch("/api/settings");
	if (!response.ok) {
		throw new Error("settings status request failed");
	}
	const body: unknown = await response.json();
	if (!isSettingsStatus(body)) {
		throw new Error("settings status payload was not recognized");
	}
	return body;
};

const isRecord = (value: unknown): value is Record<string, unknown> => {
	return typeof value === "object" && value !== null;
};

const isPresence = (value: unknown): value is SettingsPresence => {
	return value === "configured" || value === "missing" || value === "invalid";
};

const isSettingsStatus = (value: unknown): value is SettingsStatus => {
	if (
		!isRecord(value) ||
		!isRecord(value.judge) ||
		!Array.isArray(value.providers)
	) {
		return false;
	}
	if (!isRecord(value.lmStudio) || !isRecord(value.mongodb)) {
		return false;
	}
	if (
		typeof value.judge.model !== "string" ||
		typeof value.judge.backendLabel !== "string"
	) {
		return false;
	}
	if (typeof value.helperModel !== "string") {
		return false;
	}
	if (
		!isPresence(value.lmStudio.presence) ||
		!isPresence(value.mongodb.presence)
	) {
		return false;
	}
	for (const provider of value.providers) {
		if (!isRecord(provider) || typeof provider.label !== "string") {
			return false;
		}
		if (provider.presence !== "configured" && provider.presence !== "missing") {
			return false;
		}
	}
	return true;
};
