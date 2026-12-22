import { useEffect, useLayoutEffect, useRef } from "react";
import { EvaluatePage } from "./EvaluatePage.tsx";
import classes from "./evaluate.module.css";
import { readEvaluateView, writeEvaluateView } from "./evaluateState.ts";

export const EvaluateFrame = () => {
	const scrollTop = useRef(readEvaluateView().scrollTop);

	useEffect(() => {
		const main = document.querySelector("main");
		if (!(main instanceof HTMLElement)) {
			return;
		}
		const save = (): void => {
			scrollTop.current = main.scrollTop;
			writeEvaluateView({ scrollTop: main.scrollTop });
		};
		main.addEventListener("scroll", save, { passive: true });
		return () => {
			writeEvaluateView({ scrollTop: main.scrollTop });
			main.removeEventListener("scroll", save);
		};
	}, []);

	useLayoutEffect(() => {
		const main = document.querySelector("main");
		if (main instanceof HTMLElement) {
			main.scrollTop = scrollTop.current;
		}
	}, []);

	return (
		<div className={classes.frame}>
			<EvaluatePage />
		</div>
	);
};
