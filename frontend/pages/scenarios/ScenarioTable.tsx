import { ArrowUpRight, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ScenarioListItem } from "shared/types";
import classes from "./scenarios.module.css";

export const ScenarioTable = ({
	scenarios,
	busyScenario,
	onDelete,
	onOpen,
}: {
	scenarios: ScenarioListItem[];
	busyScenario: string | null;
	onDelete: (scenario: ScenarioListItem) => void;
	onOpen: (scenario: ScenarioListItem) => void;
}) => {
	const { t } = useTranslation();

	return (
		<div className={classes.tableWrap}>
			<table className={classes.table}>
				<thead>
					<tr>
						<th scope="col">{t("pages.scenarios.columns.scenario")}</th>
						<th scope="col">{t("pages.scenarios.columns.description")}</th>
						<th scope="col">{t("pages.scenarios.columns.version")}</th>
						<th scope="col">{t("pages.scenarios.columns.inference")}</th>
						<th scope="col" className={classes.actions}>
							<span className={classes.srOnly}>
								{t("pages.scenarios.columns.actions")}
							</span>
						</th>
					</tr>
				</thead>
				<tbody>
					{scenarios.map((scenario) => {
						const busy = busyScenario === scenario.scenario;
						return (
							<tr key={scenario.id} className={classes.row}>
								<td>
									<div className={classes.name}>{scenario.name}</div>
									<div className={classes.path}>
										scenarios/{scenario.scenario}
									</div>
								</td>
								<td className={classes.summary}>{scenario.description}</td>
								<td className={classes.numeric}>{scenario.version}</td>
								<td>
									{scenario.inference === "custom"
										? t("pages.scenarios.inferenceCustom")
										: t("pages.scenarios.inferenceDefault")}
								</td>
								<td className={classes.actions}>
									<button
										type="button"
										className={`${classes.iconButton} ${classes.danger}`}
										title={t("pages.scenarios.delete")}
										aria-label={t("pages.scenarios.deleteNamed", {
											name: scenario.name,
										})}
										disabled={busy}
										onClick={() => {
											onDelete(scenario);
										}}
									>
										<Trash2 size={14} strokeWidth={1.65} aria-hidden />
									</button>
									<button
										type="button"
										className={classes.iconButton}
										title={t("pages.scenarios.open")}
										aria-label={t("pages.scenarios.openNamed", {
											name: scenario.name,
										})}
										onClick={() => {
											onOpen(scenario);
										}}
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
