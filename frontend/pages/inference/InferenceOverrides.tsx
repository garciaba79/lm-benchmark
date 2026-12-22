import { ArrowDown, ArrowUp, ArrowUpDown, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { InferenceValue } from "shared/types";
import { ListScroll } from "../../components/ListScroll.tsx";
import { summarizeInference } from "./fields.ts";
import classes from "./inference.module.css";

export interface OverrideRow {
	scenario: string;
	scenarioName: string;
	key: string;
	modelName: string;
	inference: Record<string, InferenceValue>;
}

type SortKey = "scenario" | "model" | "summary";

interface InferenceOverridesProps {
	rows: readonly OverrideRow[];
	ready: boolean;
	selectedScenario: string;
	selectedModel: string;
	locked: boolean;
	onSelect: (scenario: string, model: string) => void;
	onDelete: (scenario: string, model: string) => void;
}

export const InferenceOverrides = ({
	rows,
	ready,
	selectedScenario,
	selectedModel,
	locked,
	onSelect,
	onDelete,
}: InferenceOverridesProps) => {
	const { t } = useTranslation();
	const [sortKey, setSortKey] = useState<SortKey>("scenario");
	const [ascending, setAscending] = useState(true);
	const onLabel = t("pages.inference.on");
	const offLabel = t("pages.inference.off");
	const sorted = [...rows].sort((left, right) => {
		const result = sortValue(left, sortKey, onLabel, offLabel).localeCompare(
			sortValue(right, sortKey, onLabel, offLabel),
		);
		return ascending ? result : -result;
	});

	const handleSort = (key: SortKey): void => {
		if (sortKey === key) {
			setAscending((current) => !current);
			return;
		}
		setSortKey(key);
		setAscending(true);
	};

	return (
		<section className={classes.section} aria-labelledby="stored-overrides">
			<h2 id="stored-overrides" className={classes.sectionTitle}>
				{t("pages.inference.stored")}
			</h2>
			<p className={classes.sectionText}>{t("pages.inference.storedText")}</p>
			{ready && sorted.length === 0 ? (
				<p className={classes.empty}>{t("pages.inference.none")}</p>
			) : null}
			{ready && sorted.length > 0 ? (
				<ListScroll className={classes.tableWrap} maxHeight={3000}>
					<table className={classes.table}>
						<thead>
							<tr>
								<SortHeader
									label={t("pages.inference.scenario")}
									active={sortKey === "scenario"}
									ascending={ascending}
									onSort={() => {
										handleSort("scenario");
									}}
								/>
								<SortHeader
									label={t("pages.inference.model")}
									active={sortKey === "model"}
									ascending={ascending}
									onSort={() => {
										handleSort("model");
									}}
								/>
								<SortHeader
									label={t("pages.inference.summary")}
									active={sortKey === "summary"}
									ascending={ascending}
									onSort={() => {
										handleSort("summary");
									}}
								/>
								<th scope="col">{t("pages.inference.delete")}</th>
							</tr>
						</thead>
						<tbody>
							{sorted.map((row) => {
								const selected =
									row.scenario === selectedScenario &&
									row.key === selectedModel;
								const rowClass = selected
									? `${classes.row} ${classes.rowOn}`
									: classes.row;
								const summary = summarizeInference(
									row.inference,
									onLabel,
									offLabel,
								);
								return (
									<tr
										key={`${row.scenario}:${row.key}`}
										className={rowClass}
										aria-selected={selected}
										onClick={() => {
											onSelect(row.scenario, row.key);
										}}
									>
										<td className={classes.name}>{row.scenarioName}</td>
										<td>{row.modelName}</td>
										<td className={classes.summary}>{summary}</td>
										<td>
											<button
												type="button"
												className={classes.delete}
												disabled={locked}
												aria-label={t("pages.inference.deleteNamed", {
													scenario: row.scenarioName,
													model: row.modelName,
												})}
												onClick={(event) => {
													event.stopPropagation();
													onDelete(row.scenario, row.key);
												}}
											>
												<Trash2 size={14} strokeWidth={1.65} aria-hidden />
											</button>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</ListScroll>
			) : null}
		</section>
	);
};

const SortHeader = ({
	label,
	active,
	ascending,
	onSort,
}: {
	label: string;
	active: boolean;
	ascending: boolean;
	onSort: () => void;
}) => {
	let Icon = ArrowUpDown;
	if (active && ascending) {
		Icon = ArrowUp;
	}
	if (active && !ascending) {
		Icon = ArrowDown;
	}
	return (
		<th scope="col">
			<button type="button" className={classes.sort} onClick={onSort}>
				<span>{label}</span>
				<Icon size={12} strokeWidth={1.65} aria-hidden />
			</button>
		</th>
	);
};

const sortValue = (
	row: OverrideRow,
	key: SortKey,
	onLabel: string,
	offLabel: string,
): string => {
	if (key === "model") {
		return row.modelName;
	}
	if (key === "summary") {
		return summarizeInference(row.inference, onLabel, offLabel);
	}
	return row.scenarioName;
};
