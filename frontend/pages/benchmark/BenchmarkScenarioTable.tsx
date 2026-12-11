import { ArrowUpRight } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { BenchmarkScenarioRow } from "shared/types";
import classes from "./benchmark.module.css";
import { formatLastRun } from "./formatRun.ts";

export const BenchmarkScenarioTable = ({
	scenarios,
	selected,
	now,
	onToggle,
	onOpen,
}: {
	scenarios: BenchmarkScenarioRow[];
	selected: ReadonlySet<string>;
	now: number;
	onToggle: (scenarioId: string) => void;
	onOpen: (scenarioId: string) => void;
}) => {
	const { t } = useTranslation();

	return (
		<div className={classes.tableWrap}>
			<table className={classes.table}>
				<thead>
					<tr>
						<th scope="col" className={classes.checkCell}>
							<span className={classes.srOnly}>
								{t("pages.benchmark.select")}
							</span>
						</th>
						<th scope="col">{t("pages.benchmark.columns.scenario")}</th>
						<th scope="col">{t("pages.benchmark.columns.status")}</th>
						<th scope="col">{t("pages.benchmark.columns.version")}</th>
						<th scope="col">{t("pages.benchmark.columns.description")}</th>
						<th scope="col">{t("pages.benchmark.columns.lastRun")}</th>
						<th scope="col" className={classes.detailCell}>
							<span className={classes.srOnly}>
								{t("pages.benchmark.columns.details")}
							</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{scenarios.map((scenario) => {
						const checked = selected.has(scenario.scenario);
						const rowClass = checked
							? `${classes.row} ${classes.selected}`
							: classes.row;
						const statusClass = scenario.hasResult ? undefined : classes.muted;
						const handleRowClick = (
							event: MouseEvent<HTMLTableRowElement>,
						): void => {
							const target = event.target;
							if (!(target instanceof Element)) {
								return;
							}
							if (target.closest("button, input, a, label")) {
								return;
							}
							onToggle(scenario.scenario);
						};
						const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
							event.stopPropagation();
							onOpen(scenario.scenario);
						};

						return (
							<tr
								key={scenario.id}
								className={rowClass}
								onClick={handleRowClick}
							>
								<td className={classes.checkCell}>
									<input
										className={classes.check}
										type="checkbox"
										checked={checked}
										aria-label={t("pages.benchmark.selectScenario", {
											name: scenario.name,
										})}
										onChange={() => {
											onToggle(scenario.scenario);
										}}
									/>
								</td>
								<td className={classes.name}>{scenario.name}</td>
								<td className={statusClass}>
									{scenario.hasResult
										? t("pages.benchmark.hasResult")
										: t("pages.benchmark.noResult")}
								</td>
								<td className={classes.numeric}>{scenario.version}</td>
								<td className={classes.summary}>{scenario.description}</td>
								<td
									className={
										scenario.lastRun
											? classes.numeric
											: `${classes.numeric} ${classes.muted}`
									}
								>
									{formatLastRun(scenario.lastRun, now, t)}
								</td>
								<td className={classes.detailCell}>
									<button
										type="button"
										className={classes.iconButton}
										title={t("pages.benchmark.openScenario", {
											name: scenario.name,
										})}
										aria-label={t("pages.benchmark.openScenario", {
											name: scenario.name,
										})}
										onClick={handleOpen}
									>
										<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
									</button>
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
};
