import { useEffect, useState } from "react";

const retryMs = 20_000;

/**
 * True when the data server and MongoDB are up.
 * LM Studio is required only when the caller asks for it.
 */
export const useDataReady = (needsLmStudio = false): boolean | null => {
	const [ready, setReady] = useState<boolean | null>(null);

	useEffect(() => {
		let active = true;
		const load = (): void => {
			const url = needsLmStudio ? "/api/health?lmstudio=1" : "/api/health";
			void fetch(url)
				.then(async (response) => {
					if (!response.ok) {
						return false;
					}
					const body: unknown = await response.json();
					return servicesUp(body, needsLmStudio);
				})
				.then((next) => {
					if (active) {
						setReady(next);
					}
				})
				.catch(() => {
					if (active) {
						setReady(false);
					}
				});
		};
		load();
		const timer = window.setInterval(load, retryMs);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, [needsLmStudio]);

	return ready;
};

const servicesUp = (body: unknown, needsLmStudio: boolean): boolean => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as { mongodb?: unknown; lmstudio?: unknown };
	if (record.mongodb !== "ok") {
		return false;
	}
	if (!needsLmStudio) {
		return true;
	}
	return record.lmstudio === "ok";
};
