import { useEffect, useLayoutEffect, useRef } from "react";
import { BenchmarkPage } from "./BenchmarkPage.tsx";
import classes from "./benchmark.module.css";
import { readBenchmarkView, writeBenchmarkView } from "./benchmarkState.ts";

export const BenchmarkFrame = () => {
	const scrollTop = useRef(readBenchmarkView().scrollTop);

	useEffect(() => {
		const main = document.querySelector("main");
		if (!(main instanceof HTMLElement)) {
			return;
		}
		const save = (): void => {
			scrollTop.current = main.scrollTop;
			writeBenchmarkView({ scrollTop: main.scrollTop });
		};
		main.addEventListener("scroll", save, { passive: true });
		return () => {
			writeBenchmarkView({ scrollTop: main.scrollTop });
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
			<BenchmarkPage />
		</div>
	);
};
