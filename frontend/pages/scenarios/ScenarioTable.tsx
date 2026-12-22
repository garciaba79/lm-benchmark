import type { TFunction } from "i18next";
import { ArrowUpRight, Pin, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { ScenarioListItem } from "shared/types";
import {
	List,
	type ListColumn,
	ListIconButton,
	listMarks,
} from "../../components/list/index.ts";
import type { ScenarioSortKey, SortDirection } from "./scenarioList.ts";
import classes from "./scenarios.module.css";

interface ScenarioTableProps {
	scenarios: ScenarioListItem[];
	inactive: boolean;
	pinnedKeys: ReadonlySet<string>;
	writesEnabled: boolean;
	sortKey: ScenarioSortKey;
	sortDirection: SortDirection;
	selectedIds: ReadonlySet<string>;
	onSort: (key: ScenarioSortKey) => void;
	onSelect: (scenario: ScenarioListItem, additive: boolean) => void;
	onOpen: (scenario: ScenarioListItem) => void;
	onTogglePin: (scenario: ScenarioListItem) => void;
	onRestore: (scenario: ScenarioListItem) => void;
}

export const ScenarioTable = ({
	scenarios,
	inactive,
	pinnedKeys,
	writesEnabled,
	sortKey,
	sortDirection,
	selectedIds,
	onSort,
	onSelect,
	onOpen,
	onTogglePin,
	onRestore,
}: ScenarioTableProps) => {
	const { t } = useTranslation();
	const columns = useMemo(() => {
		return scenarioColumns({
			t,
			inactive,
			pinnedKeys,
			writesEnabled,
			onOpen,
			onTogglePin,
			onRestore,
		});
	}, [t, inactive, pinnedKeys, writesEnabled, onOpen, onTogglePin, onRestore]);

	return (
		<List
			rows={scenarios}
			columns={columns}
			rowId={(scenario) => scenario.id}
			title={t("pages.scenarios.title")}
			selection="multiple"
			selectedIds={selectedIds}
			sortColumn={sortKey}
			sortDirection={sortDirection}
			onSort={(columnId) => {
				onSort(columnId as ScenarioSortKey);
			}}
			onSelect={(event) => {
				onSelect(event.row, event.additive);
			}}
			onActivate={onOpen}
			rowLabel={(scenario) => scenario.name}
		/>
	);
};

const scenarioColumns = ({
	t,
	inactive,
	pinnedKeys,
	writesEnabled,
	onOpen,
	onTogglePin,
	onRestore,
}: {
	t: TFunction;
	inactive: boolean;
	pinnedKeys: ReadonlySet<string>;
	writesEnabled: boolean;
	onOpen: (scenario: ScenarioListItem) => void;
	onTogglePin: (scenario: ScenarioListItem) => void;
	onRestore: (scenario: ScenarioListItem) => void;
}): ListColumn<ScenarioListItem>[] => {
	const columns: ListColumn<ScenarioListItem>[] = [
		{
			id: "name",
			title: t("pages.scenarios.columns.scenario"),
			width: 320,
			align: "left",
			verticalAlign: "top",
			render: (scenario) => (
				<>
					<div className={listMarks.name}>{scenario.name}</div>
					<div className={listMarks.detail}>{scenario.path}</div>
				</>
			),
		},
		{
			id: "description",
			title: t("pages.scenarios.columns.description"),
			align: "left",
			verticalAlign: "top",
			render: (scenario) => (
				<span className={listMarks.wrap}>{scenario.description}</span>
			),
		},
		{
			id: "questions",
			title: t("pages.scenarios.columns.questions"),
			width: 84,
			render: (scenario) => (
				<span className={listMarks.numeric}>{scenario.questionCount}</span>
			),
		},
	];
	if (!inactive) {
		columns.push(
			{
				id: "results",
				title: t("pages.scenarios.columns.results"),
				width: 72,
				render: (scenario) => (
					<span className={listMarks.numeric}>
						{t("pages.scenarios.resultsCount", {
							count: scenario.resultCount,
							total: scenario.activeModelCount,
						})}
					</span>
				),
			},
			{
				id: "evaluation",
				title: t("pages.scenarios.columns.evaluation"),
				width: 90,
				render: (scenario) => (
					<span
						className={
							scenario.evaluation === "complete"
								? classes.evalComplete
								: undefined
						}
					>
						{t(`pages.scenarios.evaluationStatus.${scenario.evaluation}`)}
					</span>
				),
			},
		);
	}
	if (inactive) {
		columns.push({
			id: "status",
			title: t("pages.scenarios.columns.status"),
			width: 88,
			render: (scenario) => (
				<span
					className={
						scenario.active ? classes.statusActive : classes.statusInactive
					}
				>
					{scenario.active
						? t("pages.scenarios.statusActive")
						: t("pages.scenarios.inactiveStatus")}
				</span>
			),
		});
	}
	columns.push({
		id: inactive ? "restore" : "pin",
		title: inactive
			? t("pages.scenarios.columns.restore")
			: t("pages.scenarios.columns.pin"),
		width: 68,
		sortable: false,
		render: (scenario) => {
			if (inactive) {
				return (
					<ListIconButton
						label={t("pages.scenarios.restoreNamed", { name: scenario.name })}
						title={t("pages.scenarios.restore")}
						disabled={!writesEnabled || scenario.active}
						onClick={() => {
							onRestore(scenario);
						}}
					>
						<RotateCcw size={14} strokeWidth={1.65} aria-hidden />
					</ListIconButton>
				);
			}
			const pinned = pinnedKeys.has(scenario.scenario);
			const pinLabel = pinned
				? t("pages.scenarios.unpin", { name: scenario.name })
				: t("pages.scenarios.pin", { name: scenario.name });
			return (
				<ListIconButton
					label={pinLabel}
					pressed={pinned}
					accent={pinned}
					disabled={!writesEnabled}
					onClick={() => {
						onTogglePin(scenario);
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
	});
	columns.push({
		id: "details",
		title: t("pages.scenarios.columns.details"),
		width: 68,
		sortable: false,
		render: (scenario) => (
			<ListIconButton
				label={t("pages.scenarios.openNamed", { name: scenario.name })}
				title={t("pages.scenarios.open")}
				onClick={() => {
					onOpen(scenario);
				}}
			>
				<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
			</ListIconButton>
		),
	});
	return columns;
};
