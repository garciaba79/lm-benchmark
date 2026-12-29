import { useEffect, useState } from "react";
import { lmStudioUrlKey } from "../code/serviceHealth.ts";
import {
	clearHealthNotes,
	configureHealth,
	type HealthSnapshot,
	markHealthSeen,
	readHealthSnapshot,
	removeHealthNote,
	setEvaluateProvider,
	subscribeHealth,
} from "../code/serviceHealthStore.ts";

export const useServiceHealth = (): HealthSnapshot & {
	evaluateProvider: string;
	markSeen: (ids?: string[]) => void;
	remove: (id: string) => void;
	clear: () => void;
} => {
	const [snapshot, setSnapshot] = useState(readHealthSnapshot);

	useEffect(() => {
		return subscribeHealth(setSnapshot);
	}, []);

	return {
		...snapshot,
		markSeen: markHealthSeen,
		remove: removeHealthNote,
		clear: clearHealthNotes,
	};
};

export const useConfigureHealth = (
	askLmStudio: boolean,
	lmStudioUrl: string,
): void => {
	useEffect(() => {
		configureHealth({ askLmStudio, lmStudioUrl });
	}, [askLmStudio, lmStudioUrl]);
};

export const useEvaluateHealthProvider = (provider: string): void => {
	useEffect(() => {
		setEvaluateProvider(provider);
		return () => {
			setEvaluateProvider("");
		};
	}, [provider]);
};

export const readSavedLmStudioUrl = (): string => {
	try {
		return localStorage.getItem(lmStudioUrlKey) ?? "";
	} catch {
		return "";
	}
};
