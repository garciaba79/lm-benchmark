/**
 * One job watch for the app.
 * The timer follows Job check. While the messenger is off, the watch stays
 * only while a job is still running.
 */

import { readMessengerSnapshot, subscribeMessenger } from "./messengerStore.ts";
import { loadCurrentJob } from "./modelsApi.ts";

export type JobWatchSnapshot = {
	running: boolean;
	checked: boolean;
};

let started = false;
let timer: number | null = null;
let snapshot: JobWatchSnapshot = {
	running: false,
	checked: false,
};
const listeners = new Set<(next: JobWatchSnapshot) => void>();

export const readJobWatchSnapshot = (): JobWatchSnapshot => snapshot;

export const subscribeJobWatch = (
	listener: (next: JobWatchSnapshot) => void,
): (() => void) => {
	listeners.add(listener);
	startJobWatch();
	return () => {
		listeners.delete(listener);
	};
};

const startJobWatch = (): void => {
	if (started) {
		return;
	}
	started = true;
	subscribeMessenger(() => {
		syncTimer();
		void runCheck();
	});
	void runCheck();
	syncTimer();
};

const syncTimer = (): void => {
	if (timer !== null) {
		window.clearInterval(timer);
		timer = null;
	}
	if (!shouldWatch()) {
		return;
	}
	const ms = readMessengerSnapshot().jobCheckSeconds * 1000;
	timer = window.setInterval(() => {
		void runCheck();
	}, ms);
};

const shouldWatch = (): boolean => {
	const messenger = readMessengerSnapshot();
	if (messenger.on) {
		return true;
	}
	return snapshot.running;
};

const runCheck = async (): Promise<void> => {
	try {
		const job = await loadCurrentJob();
		publish({
			running: job !== null,
			checked: true,
		});
	} catch {
		publish({
			running: false,
			checked: true,
		});
	}
	syncTimer();
};

const publish = (next: JobWatchSnapshot): void => {
	if (snapshot.running === next.running && snapshot.checked === next.checked) {
		return;
	}
	snapshot = next;
	for (const listener of listeners) {
		listener(snapshot);
	}
};
