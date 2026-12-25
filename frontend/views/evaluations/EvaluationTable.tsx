import type { TFunction } from "i18next";
import { ArrowUpRight, Pin } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { EvaluationListItem } from "shared/types";
import {
	List,
	type ListColumn,
	ListIconButton,
	listMarks,
} from "../../components/list/index.ts";
import classes from "./evaluationList.module.css";
import type { EvaluationSortKey, SortDirection } from "./evaluationList.ts";
import { formatEvaluatedDate, formatScore } from "./formatReport.ts";

interface EvaluationTableProps {
	rows: EvaluationListItem[];
	pinnedKeys: ReadonlySet<string>;
	writesEnabled: boolean;
	sortKey: EvaluationSortKey;
	sortDirection: SortDirection;
	selectedIds: ReadonlySet<string>;
	onSort: (key: EvaluationSortKey) => void;
	onSelect: (row: EvaluationListItem, additive: boolean) => void;
	onOpen: (row: EvaluationListItem) => void;
	onTogglePin: (row: EvaluationListItem) => void;
	rowId: (row: EvaluationListItem) => string;
	pinKey: (row: EvaluationListItem) => string;
}

export const EvaluationTable = ({
	rows,
	pinnedKeys,
	writesEnabled,
	sortKey,
	sortDirection,
	selectedIds,
	onSort,
	onSelect,
	onOpen,
	onTogglePin,
	rowId,
	pinKey,
}: EvaluationTableProps) => {
	const { t } = useTranslation();
	const columns = useMemo(() => {
		return evaluationColumns({
			t,
			pinnedKeys,
			writesEnabled,
			onOpen,
			onTogglePin,
			pinKey,
		});
	}, [t, pinnedKeys, writesEnabled, onOpen, onTogglePin, pinKey]);

	return (
		<List
			rows={rows}
			columns={columns}
			rowId={rowId}
			title={t("pages.evaluations.title")}
			selection="multiple"
			selectedIds={selectedIds}
			sortColumn={sortKey}
			sortDirection={sortDirection}
			onSort={(columnId) => {
				onSort(columnId as EvaluationSortKey);
			}}
			onSelect={(event) => {
				onSelect(event.row, event.additive);
			}}
			onActivate={onOpen}
			rowLabel={(row) => row.name}
		/>
	);
};

const evaluationColumns = ({
	t,
	pinnedKeys,
	writesEnabled,
	onOpen,
	onTogglePin,
	pinKey,
}: {
	t: TFunction;
	pinnedKeys: ReadonlySet<string>;
	writesEnabled: boolean;
	onOpen: (row: EvaluationListItem) => void;
	onTogglePin: (row: EvaluationListItem) => void;
	pinKey: (row: EvaluationListItem) => string;
}): ListColumn<EvaluationListItem>[] => {
	return [
		{
			id: "name",
			title: t("pages.evaluations.listColumns.scenario"),
			align: "left",
			verticalAlign: "top",
			render: (row) => (
				<>
					<div className={listMarks.name}>{row.name}</div>
					<div className={listMarks.detail}>{row.scenario}</div>
				</>
			),
		},
		{
			id: "status",
			title: t("pages.evaluations.listColumns.status"),
			width: 110,
			align: "left",
			verticalAlign: "top",
			render: (row) => (
				<span
					className={
						row.status === "complete" ? classes.statusComplete : undefined
					}
				>
					{t(`pages.evaluations.listStatus.${row.status}`)}
				</span>
			),
		},
		{
			id: "models",
			title: t("pages.evaluations.listColumns.models"),
			width: 96,
			verticalAlign: "top",
			render: (row) => (
				<span className={listMarks.numeric}>
					{t("pages.evaluations.listModels", {
						count: row.scoredModels,
						total: row.answeredModels,
					})}
				</span>
			),
		},
		{
			id: "topScore",
			title: t("pages.evaluations.listColumns.topScore"),
			width: 96,
			verticalAlign: "top",
			render: (row) => (
				<span className={listMarks.numeric}>{formatScore(row.topScore)}</span>
			),
		},
		{
			id: "evaluated",
			title: t("pages.evaluations.listColumns.evaluated"),
			width: 128,
			align: "left",
			verticalAlign: "top",
			render: (row) => (
				<span className={listMarks.numeric}>
					{formatEvaluatedDate(row.evaluated)}
				</span>
			),
		},
		{
			id: "pin",
			title: t("pages.evaluations.listColumns.pin"),
			width: 68,
			sortable: false,
			verticalAlign: "top",
			render: (row) => {
				const pinned = pinnedKeys.has(pinKey(row));
				const label = pinned
					? t("pages.evaluations.listUnpin", { name: row.name })
					: t("pages.evaluations.listPin", { name: row.name });
				return (
					<ListIconButton
						label={label}
						pressed={pinned}
						accent={pinned}
						disabled={!writesEnabled}
						onClick={() => {
							onTogglePin(row);
						}}
					>
						<Pin
							size={14}
							strokeWidth={1.65}
							fill={pinned ? "currentColor" : "none"}
							aria-hidden
						/>
					</ListIconButton>
				);
			},
		},
		{
			id: "details",
			title: t("pages.evaluations.listColumns.details"),
			width: 68,
			sortable: false,
			verticalAlign: "top",
			render: (row) => (
				<ListIconButton
					label={t("pages.evaluations.listOpenNamed", { name: row.name })}
					title={t("pages.evaluations.listOpen")}
					onClick={() => {
						onOpen(row);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</ListIconButton>
			),
		},
	];
};
