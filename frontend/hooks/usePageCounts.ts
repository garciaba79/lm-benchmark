import { useCallback, useEffect, useState } from "react";
import {
	clearConsoleReport,
	reportConsoleErrorOnce,
} from "../code/consoleReport.ts";
import { loadPageCounts, type PageCounts } from "../code/countsApi.ts";
import { useDataReady } from "./useDataReady.ts";
import { useReloadWhenReady } from "./useReloadWhenReady.ts";

export const usePageCounts = (): PageCounts | null => {
	const [counts, setCounts] = useState<PageCounts | null>(null);
	const dataReady = useDataReady();

	const reload = useCallback((): void => {
		void loadPageCounts()
			.then((next) => {
				setCounts(next);
				clearConsoleReport("page-counts");
			})
			.catch((reason: unknown) => {
				reportConsoleErrorOnce("page-counts", reason);
			});
	}, []);

	useEffect(() => {
		reload();
	}, [reload]);
	useReloadWhenReady(dataReady, reload);

	return counts;
};
