import { useCallback, useEffect, useState } from "react";
import type { ScenarioListFilter, ScenarioListPayload } from "shared/types";
import { loadScenarioList } from "../code/scenariosApi.ts";
import { useDataReady } from "./useDataReady.ts";
import { useReloadWhenReady } from "./useReloadWhenReady.ts";

export const useScenarioList = (
	filter: ScenarioListFilter,
): {
	payload: ScenarioListPayload | null;
	error: string | null;
	loading: boolean;
	reload: () => Promise<void>;
} => {
	const [payload, setPayload] = useState<ScenarioListPayload | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	const reload = useCallback(async (): Promise<void> => {
		try {
			const next = await loadScenarioList(filter);
			setPayload(next);
			setError(null);
		} catch (reason) {
			const message = reason instanceof Error ? reason.message : "";
			setError(message);
		} finally {
			setLoading(false);
		}
	}, [filter]);

	useEffect(() => {
		setLoading(true);
		void reload();
	}, [reload]);

	const dataReady = useDataReady();
	useReloadWhenReady(dataReady, () => {
		void reload();
	});

	return { payload, error, loading, reload };
};
