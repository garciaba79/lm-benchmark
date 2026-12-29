import { useCallback, useEffect, useState } from "react";
import type { ModelFilter, ModelListPayload } from "shared/types";
import {
	clearConsoleReport,
	reportConsoleErrorOnce,
} from "../code/consoleReport.ts";
import { loadModelList } from "../code/modelsApi.ts";
import { useDataReady } from "./useDataReady.ts";
import { useReloadWhenReady } from "./useReloadWhenReady.ts";

export const useModelList = (
	filter: ModelFilter,
): {
	payload: ModelListPayload | null;
	error: string | null;
	loading: boolean;
	reload: () => Promise<void>;
} => {
	const [payload, setPayload] = useState<ModelListPayload | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	const dataReady = useDataReady();
	const scope = `models:${filter}`;

	const reload = useCallback(async (): Promise<void> => {
		try {
			const next = await loadModelList(filter);
			setPayload(next);
			setError(null);
			clearConsoleReport(scope);
		} catch (reason) {
			const message = reason instanceof Error ? reason.message : "";
			setError(message || "unavailable");
			reportConsoleErrorOnce(scope, reason);
		} finally {
			setLoading(false);
		}
	}, [filter, scope]);

	useEffect(() => {
		setLoading(true);
		void reload();
	}, [reload]);

	useReloadWhenReady(dataReady, () => {
		void reload();
	});

	return { payload, error, loading, reload };
};
