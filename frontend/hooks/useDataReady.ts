import { useEffect, useState } from "react";

const retryMs = 20_000;

/** True when the data server is up and MongoDB answered. */
export const useDataReady = (): boolean | null => {
	const [ready, setReady] = useState<boolean | null>(null);

	useEffect(() => {
		let active = true;
		const load = (): void => {
			void fetch("/api/health")
				.then(async (response) => {
					if (!response.ok) {
						return false;
					}
					const body: unknown = await response.json();
					if (!body || typeof body !== "object") {
						return false;
					}
					return (body as { mongodb?: unknown }).mongodb === "ok";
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
