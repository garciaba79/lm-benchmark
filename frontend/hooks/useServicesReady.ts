import { useEffect, useState } from "react";

const retryMs = 20_000;

/**
 * True when the data server, MongoDB, and LM Studio are all up.
 * Unknown and down both count as not ready.
 */
export const useServicesReady = (): boolean | null => {
	const [ready, setReady] = useState<boolean | null>(null);

	useEffect(() => {
		let active = true;
		const load = (): void => {
			void fetch("/api/health?lmstudio=1")
				.then(async (response) => {
					if (!response.ok) {
						return false;
					}
					const body: unknown = await response.json();
					return servicesUp(body);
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
	}, []);

	return ready;
};

const servicesUp = (body: unknown): boolean => {
	if (!body || typeof body !== "object") {
		return false;
	}
	const record = body as { mongodb?: unknown; lmstudio?: unknown };
	return record.mongodb === "ok" && record.lmstudio === "ok";
};
