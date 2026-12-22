import type { TFunction } from "i18next";
import { ArrowUpRight } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
	List,
	type ListColumn,
	ListIconButton,
	listMarks,
} from "../../components/list/index.ts";
import type {
	ScenarioLine,
	ScenarioSortKey,
	SortDirection,
} from "./formatRun.ts";
import { formatLastRun } from "./formatRun.ts";

interface BenchmarkScenarioTableProps {
	scenarios: ScenarioLine[];
	selected: ReadonlySet<string>;
	sortKey: ScenarioSortKey;
	sortDirection: SortDirection;
	now: number;
	onSort: (key: ScenarioSortKey) => void;
	onToggle: (scenarioId: string) => void;
	onOpen: (scenarioId: string) => void;
}

export const BenchmarkScenarioTable = ({
	scenarios,
	selected,
	sortKey,
	sortDirection,
	now,
	onSort,
	onToggle,
	onOpen,
}: BenchmarkScenarioTableProps) => {
	const { t } = useTranslation();
	const columns = useMemo(() => {
		return scenarioColumns(t, now, onOpen);
	}, [t, now, onOpen]);

	return (
		<List
			rows={scenarios}
			columns={columns}
			rowId={(scenario) => scenario.scenario}
			title={t("pages.benchmark.scenarioSelection")}
			selection="multiple"
			selectedIds={selected}
			showCheckbox
			toggleOnClick
			enableKeyboardSelection
			enableFocusBorders
			sortColumn={sortKey}
			sortDirection={sortDirection}
			onSort={(columnId) => {
				onSort(columnId as ScenarioSortKey);
			}}
			onSelect={(event) => {
				onToggle(event.id);
			}}
			rowLabel={(scenario) => scenario.name}
		/>
	);
};

const scenarioColumns = (
	t: TFunction,
	now: number,
	onOpen: (scenarioId: string) => void,
): ListColumn<ScenarioLine>[] => {
	return [
		{
			id: "name",
			title: t("pages.benchmark.columns.scenario"),
			width: "22%",
			align: "left",
			verticalAlign: "top",
			render: (scenario) => (
				<div className={listMarks.name}>{scenario.name}</div>
			),
		},
		{
			id: "status",
			title: t("pages.benchmark.columns.status"),
			width: 96,
			verticalAlign: "top",
			render: (scenario) => (
				<span className={listMarks.nowrap}>
					{t(`pages.benchmark.statusWord.${scenario.status}`)}
				</span>
			),
		},
		{
			id: "description",
			title: t("pages.benchmark.columns.description"),
			align: "left",
			verticalAlign: "top",
			render: (scenario) => (
				<span className={listMarks.wrap}>{scenario.description}</span>
			),
		},
		{
			id: "lastRun",
			title: t("pages.benchmark.columns.lastRun"),
			width: 112,
			verticalAlign: "top",
			render: (scenario) => (
				<span
					className={
						scenario.lastRun
							? listMarks.numeric
							: `${listMarks.numeric} ${listMarks.muted}`
					}
				>
					{formatLastRun(scenario.lastRun, now, t)}
				</span>
			),
		},
		{
			id: "details",
			title: t("pages.benchmark.columns.details"),
			width: 68,
			sortable: false,
			verticalAlign: "top",
			render: (scenario, cell) => (
				<ListIconButton
					label={t("pages.benchmark.openScenario", { name: scenario.name })}
					accent={cell.selected}
					onClick={() => {
						onOpen(scenario.id);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</ListIconButton>
			),
		},
	];
};
