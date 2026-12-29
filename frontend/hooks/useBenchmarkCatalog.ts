import { useCallback, useEffect, useState } from "react";
import type { BenchmarkCatalog } from "shared/types";
import { loadBenchmarkCatalog } from "../code/benchmarkApi.ts";
import { useReloadWhenReady } from "./useReloadWhenReady.ts";
import { useServicesReady } from "./useServicesReady.ts";

export const useBenchmarkCatalog = (): {
	catalog: BenchmarkCatalog | null;
	error: string | null;
	loading: boolean;
	reload: () => Promise<void>;
} => {
	const [catalog, setCatalog] = useState<BenchmarkCatalog | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	const reload = useCallback(async (): Promise<void> => {
		try {
			const next = await loadBenchmarkCatalog();
			setCatalog(next);
			setError(null);
		} catch (reason) {
			const message = reason instanceof Error ? reason.message : "";
			setError(message);
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		setLoading(true);
		void reload();
	}, [reload]);

	const servicesReady = useServicesReady();
	useReloadWhenReady(servicesReady, () => {
		void reload();
	});

	return { catalog, error, loading, reload };
};
