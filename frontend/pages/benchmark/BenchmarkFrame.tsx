import { useEffect, useLayoutEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BenchmarkPage } from "./BenchmarkPage.tsx";
import { readBenchmarkView, writeBenchmarkView } from "./benchmarkState.ts";

export const BenchmarkFrame = () => {
	const { pathname } = useLocation();
	const list = pathname === "/benchmark";
	const scrollTop = useRef(readBenchmarkView().scrollTop);
	const onList = useRef(list);

	useEffect(() => {
		const main = document.querySelector("main");
		if (!(main instanceof HTMLElement)) {
			return;
		}
		const save = (): void => {
			if (!onList.current) {
				return;
			}
			scrollTop.current = main.scrollTop;
			writeBenchmarkView({ scrollTop: main.scrollTop });
		};
		main.addEventListener("scroll", save, { passive: true });
		return () => {
			if (onList.current) {
				writeBenchmarkView({ scrollTop: main.scrollTop });
			}
			main.removeEventListener("scroll", save);
		};
	}, []);

	useLayoutEffect(() => {
		const main = document.querySelector("main");
		if (!list) {
			if (onList.current && main instanceof HTMLElement) {
				scrollTop.current = main.scrollTop;
				writeBenchmarkView({ scrollTop: main.scrollTop });
				onList.current = false;
				main.scrollTop = 0;
				return;
			}
			onList.current = false;
			return;
		}
		onList.current = true;
		if (main instanceof HTMLElement) {
			main.scrollTop = scrollTop.current;
		}
	}, [list]);

	return (
		<>
			<div hidden={!list}>
				<BenchmarkPage />
			</div>
			{list ? null : <Outlet />}
		</>
	);
};
