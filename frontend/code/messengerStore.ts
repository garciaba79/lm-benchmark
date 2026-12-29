/**
 * Messenger switch and timer values from the settings document.
 * ConsoleHost writes them. Health, jobs, and pages read them.
 */

import { defaultConsoleSettings } from "shared/types";

export type MessengerSnapshot = {
	on: boolean;
	healthSeconds: number;
	notificationSeconds: number;
	jobCheckSeconds: number;
	jobWaitMs: number;
	logCheckMs: number;
};

const defaults = (): MessengerSnapshot => ({
	on: defaultConsoleSettings.messenger,
	healthSeconds: defaultConsoleSettings.healthSeconds,
	notificationSeconds: defaultConsoleSettings.notificationSeconds,
	jobCheckSeconds: defaultConsoleSettings.jobCheckSeconds,
	jobWaitMs: defaultConsoleSettings.jobWaitMs,
	logCheckMs: defaultConsoleSettings.logCheckMs,
});

let snapshot: MessengerSnapshot = defaults();
const listeners = new Set<(next: MessengerSnapshot) => void>();

export const readMessengerSnapshot = (): MessengerSnapshot => snapshot;

export const subscribeMessenger = (
	listener: (next: MessengerSnapshot) => void,
): (() => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

export const applyMessengerSettings = (consoleSettings: {
	messenger?: boolean;
	healthSeconds?: number;
	notificationSeconds?: number;
	jobCheckSeconds?: number;
	jobWaitMs?: number;
	logCheckMs?: number;
}): void => {
	const next: MessengerSnapshot = {
		on: consoleSettings.messenger ?? defaultConsoleSettings.messenger,
		healthSeconds:
			consoleSettings.healthSeconds ?? defaultConsoleSettings.healthSeconds,
		notificationSeconds:
			consoleSettings.notificationSeconds ??
			defaultConsoleSettings.notificationSeconds,
		jobCheckSeconds:
			consoleSettings.jobCheckSeconds ?? defaultConsoleSettings.jobCheckSeconds,
		jobWaitMs: consoleSettings.jobWaitMs ?? defaultConsoleSettings.jobWaitMs,
		logCheckMs: consoleSettings.logCheckMs ?? defaultConsoleSettings.logCheckMs,
	};
	if (sameSnapshot(snapshot, next)) {
		return;
	}
	snapshot = next;
	for (const listener of listeners) {
		listener(snapshot);
	}
};

const sameSnapshot = (
	left: MessengerSnapshot,
	right: MessengerSnapshot,
): boolean => {
	return (
		left.on === right.on &&
		left.healthSeconds === right.healthSeconds &&
		left.notificationSeconds === right.notificationSeconds &&
		left.jobCheckSeconds === right.jobCheckSeconds &&
		left.jobWaitMs === right.jobWaitMs &&
		left.logCheckMs === right.logCheckMs
	);
};
