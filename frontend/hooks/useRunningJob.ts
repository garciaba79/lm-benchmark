import { useEffect, useState } from "react";
import { loadCurrentJob } from "../code/modelsApi.ts";

/** True while any models, scenarios, benchmark, evaluate, or import job is running. */
export const useRunningJob = (): boolean => {
	const [running, setRunning] = useState(false);

	useEffect(() => {
		let active = true;
		const read = (): void => {
			loadCurrentJob()
				.then((job) => {
					if (active) {
						setRunning(job !== null);
					}
				})
				.catch(() => {
					if (active) {
						setRunning(false);
					}
				});
		};
		read();
		const timer = window.setInterval(read, 1000);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, []);

	return running;
};
