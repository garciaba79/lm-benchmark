import { useEffect, useState } from "react";
import type { SettingsStatus } from "shared/types";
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
			setStatus(next);
			setError(false);
		});
	}, []);

	useEffect(() => {
		let active = true;
		loadSettingsStatus()
			.then((next) => {
				if (active) {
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
				setStatus(next);
				setError(false);
			})
			.catch(() => {
				setError(true);
			});
	});

	return { status, error, setStatus };
};
