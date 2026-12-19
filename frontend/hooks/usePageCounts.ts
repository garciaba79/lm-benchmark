import { useEffect, useState } from "react";
import { reportConsoleError } from "../code/consoleReport.ts";
import { loadPageCounts, type PageCounts } from "../code/countsApi.ts";

export const usePageCounts = (): PageCounts | null => {
	const [counts, setCounts] = useState<PageCounts | null>(null);

	useEffect(() => {
		let active = true;
		void loadPageCounts()
			.then((next) => {
				if (active) {
					setCounts(next);
				}
			})
			.catch((reason: unknown) => {
				reportConsoleError(reason);
			});
		return () => {
			active = false;
		};
	}, []);

	return counts;
};
