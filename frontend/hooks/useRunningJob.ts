import { useEffect, useState } from "react";
import {
	readJobWatchSnapshot,
	subscribeJobWatch,
} from "../code/jobWatchStore.ts";

/** True while any models, scenarios, benchmark, evaluate, or import job is running. */
export const useRunningJob = (): boolean => {
	const [running, setRunning] = useState(() => readJobWatchSnapshot().running);

	useEffect(() => {
		return subscribeJobWatch((next) => {
			setRunning(next.running);
		});
	}, []);

	return running;
};
