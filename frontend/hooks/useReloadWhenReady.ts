import { useEffect, useRef } from "react";

/** Reloads after required services recover. The first ready check does not reload. */
export const useReloadWhenReady = (
	ready: boolean | null,
	reload: () => void,
): void => {
	const previous = useRef(ready);
	const sawDown = useRef(ready === false);

	useEffect(() => {
		const wasReady = previous.current;
		previous.current = ready;
		if (ready === false) {
			sawDown.current = true;
		}
		if (ready === true && (wasReady === false || sawDown.current)) {
			sawDown.current = false;
			if (wasReady !== true) {
				reload();
			}
		}
	}, [ready, reload]);
};
