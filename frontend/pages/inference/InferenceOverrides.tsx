import type { TFunction } from "i18next";
import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { InferenceValue } from "shared/types";
import {
	List,
	type ListColumn,
	ListIconButton,
	listMarks,
} from "../../components/list/index.ts";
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
	const columns = useMemo(() => {
		return overrideColumns(t, onLabel, offLabel, locked, onDelete);
	}, [t, onLabel, offLabel, locked, onDelete]);
	const selectedIds =
		selectedScenario && selectedModel
			? new Set([rowIdentity(selectedScenario, selectedModel)])
			: new Set<string>();

	const handleSort = (columnId: string): void => {
		const key = columnId as SortKey;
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
				<List
					rows={sorted}
					columns={columns}
					rowId={(row) => rowIdentity(row.scenario, row.key)}
					title={t("pages.inference.stored")}
					selection="single"
					selectedIds={selectedIds}
					sortColumn={sortKey}
					sortDirection={ascending ? "asc" : "desc"}
					onSort={handleSort}
					onSelect={(event) => {
						onSelect(event.row.scenario, event.row.key);
					}}
					rowLabel={(row) => `${row.scenarioName}, ${row.modelName}`}
				/>
			) : null}
		</section>
	);
};

const overrideColumns = (
	t: TFunction,
	onLabel: string,
	offLabel: string,
	locked: boolean,
	onDelete: (scenario: string, model: string) => void,
): ListColumn<OverrideRow>[] => {
	return [
		{
			id: "scenario",
			title: t("pages.inference.scenario"),
			align: "left",
			render: (row) => <div className={listMarks.name}>{row.scenarioName}</div>,
		},
		{
			id: "model",
			title: t("pages.inference.model"),
			align: "left",
			render: (row) => row.modelName,
		},
		{
			id: "summary",
			title: t("pages.inference.summary"),
			align: "left",
			render: (row) => (
				<span className={listMarks.mono}>
					{summarizeInference(row.inference, onLabel, offLabel)}
				</span>
			),
		},
		{
			id: "delete",
			title: t("pages.inference.delete"),
			width: 72,
			sortable: false,
			render: (row) => (
				<ListIconButton
					label={t("pages.inference.deleteNamed", {
						scenario: row.scenarioName,
						model: row.modelName,
					})}
					danger
					disabled={locked}
					onClick={() => {
						onDelete(row.scenario, row.key);
					}}
				>
					<Trash2 size={14} strokeWidth={1.65} aria-hidden />
				</ListIconButton>
			),
		},
	];
};

const rowIdentity = (scenario: string, model: string): string => {
	return `${scenario}:${model}`;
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
