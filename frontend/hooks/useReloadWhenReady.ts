import { useEffect, useRef } from "react";

/** Reloads after required services recover. The first ready check does not reload. */
export const useReloadWhenReady = (
	ready: boolean | null,
	reload: () => void,
): void => {
	const previous = useRef(ready);

	useEffect(() => {
		const wasReady = previous.current;
		previous.current = ready;
		if (wasReady === false && ready === true) {
			reload();
		}
	}, [ready, reload]);
};
