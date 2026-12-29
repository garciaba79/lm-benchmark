import { useEffect, useState } from "react";
import type { SettingsStatus } from "shared/types";
import { applyMessengerSettings } from "../code/messengerStore.ts";
import {
	loadSettingsStatus,
	subscribeSettingsStatus,
} from "../code/settingsStatus.ts";
import { useDataReady } from "./useDataReady.ts";
import { useReloadWhenReady } from "./useReloadWhenReady.ts";

export const useSettingsStatus = (): {
	status: SettingsStatus | null;
	error: boolean;
	setStatus: (status: SettingsStatus) => void;
} => {
	const [status, setStatus] = useState<SettingsStatus | null>(null);
	const [error, setError] = useState(false);

	useEffect(() => {
		return subscribeSettingsStatus((next) => {
			applyMessengerSettings(next.console);
			setStatus(next);
			setError(false);
		});
	}, []);

	useEffect(() => {
		let active = true;
		loadSettingsStatus()
			.then((next) => {
				if (active) {
					applyMessengerSettings(next.console);
					setStatus(next);
				}
			})
			.catch(() => {
				if (active) {
					setError(true);
				}
			});
		return () => {
			active = false;
		};
	}, []);

	const dataReady = useDataReady();
	useReloadWhenReady(dataReady, () => {
		void loadSettingsStatus()
			.then((next) => {
				applyMessengerSettings(next.console);
				setStatus(next);
				setError(false);
			})
			.catch(() => {
				setError(true);
			});
	});

	return { status, error, setStatus };
};
