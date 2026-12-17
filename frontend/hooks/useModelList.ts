import { useCallback, useEffect, useState } from "react";
import type { ModelFilter, ModelListPayload } from "shared/types";
import { reportConsoleError } from "../code/consoleReport.ts";
import { loadModelList } from "../code/modelsApi.ts";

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

	const reload = useCallback(async (): Promise<void> => {
		try {
			const next = await loadModelList(filter);
			setPayload(next);
			setError(null);
		} catch (reason) {
			const message = reason instanceof Error ? reason.message : "";
			setError(message || "unavailable");
			reportConsoleError(reason);
		} finally {
			setLoading(false);
		}
	}, [filter]);

	useEffect(() => {
		setLoading(true);
		void reload();
	}, [reload]);

	return { payload, error, loading, reload };
};
