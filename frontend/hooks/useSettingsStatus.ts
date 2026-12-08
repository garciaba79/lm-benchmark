import { useEffect, useState } from "react";
import type { SettingsStatus } from "shared/types";
import { loadSettingsStatus } from "../code/settingsStatus.ts";

export const useSettingsStatus = (): {
	status: SettingsStatus | null;
	error: boolean;
	setStatus: (status: SettingsStatus) => void;
} => {
	const [status, setStatus] = useState<SettingsStatus | null>(null);
	const [error, setError] = useState(false);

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

	return { status, error, setStatus };
};
