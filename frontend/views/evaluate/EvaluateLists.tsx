import type { TFunction } from "i18next";
import { ArrowUpRight, Search } from "lucide-react";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
	List,
	type ListColumn,
	ListIconButton,
	listMarks,
} from "../../components/list/index.ts";
import classes from "./evaluate.module.css";
import type {
	ModelSortKey,
	ScenarioSortKey,
	ScenarioStatusFilter,
	SortDirection,
} from "./evaluateState.ts";
import {
	formatLastEvaluated,
	type ModelLine,
	type ScenarioLine,
} from "./formatEvaluate.ts";

interface ScenarioListProps {
	rows: ScenarioLine[];
	checked: readonly string[];
	query: string;
	status: ScenarioStatusFilter | null;
	sortKey: ScenarioSortKey;
	sortDirection: SortDirection;
	now: number;
	onQuery: (value: string) => void;
	onStatus: (value: ScenarioStatusFilter) => void;
	onSort: (key: ScenarioSortKey) => void;
	onChecked: (next: string[]) => void;
	onAll: () => void;
	onNone: () => void;
	onOpen: (id: string) => void;
}

export const EvaluateScenarioList = ({
	rows,
	checked,
	query,
	status,
	sortKey,
	sortDirection,
	now,
	onQuery,
	onStatus,
	onSort,
	onChecked,
	onAll,
	onNone,
	onOpen,
}: ScenarioListProps) => {
	const { t } = useTranslation();
	const checkedSet = useMemo(() => new Set(checked), [checked]);
	const allOn =
		rows.length > 0 && rows.every((row) => checkedSet.has(row.scenario));
	const noneOn = rows.every((row) => !checkedSet.has(row.scenario));
	const columns = useMemo(() => {
		return scenarioColumns(t, now, onOpen);
	}, [t, now, onOpen]);

	return (
		<section
			className={classes.section}
			aria-label={t("pages.evaluate.scenarios")}
		>
			<div className={classes.toolbar}>
				<label
					className={`${classes.search} ${classes.searchWide} ${classes.searchScenarios}`}
				>
					<span className={classes.searchIcon} aria-hidden>
						<Search size={14} strokeWidth={1.65} />
					</span>
					<input
						type="search"
						className={classes.searchInput}
						value={query}
						placeholder={t("pages.evaluate.searchScenariosPlaceholder")}
						aria-label={t("pages.evaluate.searchScenarios")}
						onChange={(event) => {
							onQuery(event.target.value);
						}}
					/>
				</label>
				<fieldset
					className={classes.segmented}
					aria-label={t("pages.evaluate.scenarioSelection")}
				>
					<button
						type="button"
						className={classes.segment}
						aria-pressed={allOn}
						onClick={onAll}
					>
						{t("pages.evaluate.allRows")}
					</button>
					<button
						type="button"
						className={classes.segment}
						aria-pressed={noneOn}
						onClick={onNone}
					>
						{t("pages.evaluate.noneRows")}
					</button>
				</fieldset>
				<fieldset
					className={classes.segmented}
					aria-label={t("pages.evaluate.statusFilter")}
				>
					{(["complete", "partial", "none"] as const).map((word) => (
						<button
							key={word}
							type="button"
							className={classes.segment}
							aria-pressed={status === word}
							onClick={() => {
								onStatus(word);
							}}
						>
							{t(`pages.evaluate.statusWord.${word}`)}
						</button>
					))}
				</fieldset>
			</div>
			<List
				rows={rows}
				columns={columns}
				rowId={(row) => row.scenario}
				title={t("pages.evaluate.scenarios")}
				selection="multiple"
				selectedIds={checkedSet}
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
					onChecked(toggleId(checked, event.id));
				}}
				rowLabel={(row) => row.name}
			/>
			{rows.length === 0 ? (
				<p className={classes.empty}>
					{query.trim() || status
						? t("pages.evaluate.noScenarioMatch")
						: t("pages.evaluate.emptyScenarios")}
				</p>
			) : null}
		</section>
	);
};

interface ModelListProps {
	rows: ModelLine[];
	checked: readonly string[];
	query: string;
	sortKey: ModelSortKey;
	sortDirection: SortDirection;
	onQuery: (value: string) => void;
	onSort: (key: ModelSortKey) => void;
	onChecked: (next: string[]) => void;
	onAll: () => void;
	onNone: () => void;
	onOpen: (id: string) => void;
}

export const EvaluateModelList = ({
	rows,
	checked,
	query,
	sortKey,
	sortDirection,
	onQuery,
	onSort,
	onChecked,
	onAll,
	onNone,
	onOpen,
}: ModelListProps) => {
	const { t } = useTranslation();
	const checkedSet = useMemo(() => new Set(checked), [checked]);
	const allOn = rows.length > 0 && rows.every((row) => checkedSet.has(row.key));
	const noneOn = rows.every((row) => !checkedSet.has(row.key));
	const columns = useMemo(() => {
		return modelColumns(t, onOpen);
	}, [t, onOpen]);

	return (
		<section
			className={classes.section}
			aria-label={t("pages.evaluate.models")}
		>
			<div className={classes.toolbar}>
				<label className={`${classes.search} ${classes.searchWide}`}>
					<span className={classes.searchIcon} aria-hidden>
						<Search size={14} strokeWidth={1.65} />
					</span>
					<input
						type="search"
						className={classes.searchInput}
						value={query}
						placeholder={t("pages.evaluate.searchModelsPlaceholder")}
						aria-label={t("pages.evaluate.searchModels")}
						onChange={(event) => {
							onQuery(event.target.value);
						}}
					/>
				</label>
				<fieldset
					className={classes.segmented}
					aria-label={t("pages.evaluate.modelSelection")}
				>
					<button
						type="button"
						className={classes.segment}
						aria-pressed={allOn}
						onClick={onAll}
					>
						{t("pages.evaluate.allRows")}
					</button>
					<button
						type="button"
						className={classes.segment}
						aria-pressed={noneOn}
						onClick={onNone}
					>
						{t("pages.evaluate.noneRows")}
					</button>
				</fieldset>
			</div>
			<List
				rows={rows}
				columns={columns}
				rowId={(row) => row.key}
				title={t("pages.evaluate.models")}
				selection="multiple"
				selectedIds={checkedSet}
				showCheckbox
				toggleOnClick
				enableKeyboardSelection
				enableFocusBorders
				sortColumn={sortKey}
				sortDirection={sortDirection}
				onSort={(columnId) => {
					onSort(columnId as ModelSortKey);
				}}
				onSelect={(event) => {
					onChecked(toggleId(checked, event.id));
				}}
				rowLabel={(row) => row.displayName}
			/>
			{rows.length === 0 ? (
				<p className={classes.empty}>
					{query.trim()
						? t("pages.evaluate.noModelMatch")
						: t("pages.evaluate.emptyModels")}
				</p>
			) : null}
		</section>
	);
};

const scenarioColumns = (
	t: TFunction,
	now: number,
	onOpen: (id: string) => void,
): ListColumn<ScenarioLine>[] => {
	return [
		{
			id: "name",
			title: t("pages.evaluate.columns.scenario"),
			width: "22%",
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
			id: "description",
			title: t("pages.evaluate.columns.description"),
			align: "left",
			verticalAlign: "top",
			render: (row) => (
				<span className={listMarks.wrap}>{row.description}</span>
			),
		},
		{
			id: "status",
			title: t("pages.evaluate.columns.status"),
			width: 78,
			verticalAlign: "top",
			render: (row) => (
				<span
					className={
						row.status === "complete"
							? `${listMarks.nowrap} ${classes.statusComplete}`
							: listMarks.nowrap
					}
				>
					{t(`pages.evaluate.statusWord.${row.status}`)}
				</span>
			),
		},
		{
			id: "lastEvaluated",
			title: t("pages.evaluate.columns.lastEvaluated"),
			width: 96,
			verticalAlign: "top",
			render: (row) => (
				<span className={listMarks.numeric}>
					{formatLastEvaluated(row.lastEvaluated, now, t)}
				</span>
			),
		},
		{
			id: "details",
			title: t("pages.evaluate.columns.details"),
			width: 64,
			sortable: false,
			render: (row) => (
				<ListIconButton
					label={t("pages.evaluate.openScenario", { name: row.name })}
					onClick={() => {
						onOpen(row.id);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</ListIconButton>
			),
		},
	];
};

const modelColumns = (
	t: TFunction,
	onOpen: (id: string) => void,
): ListColumn<ModelLine>[] => {
	return [
		{
			id: "name",
			title: t("pages.evaluate.columns.model"),
			align: "left",
			render: (row) => <div className={listMarks.name}>{row.displayName}</div>,
		},
		{
			id: "status",
			title: t("pages.evaluate.columns.status"),
			width: 78,
			render: (row) => (
				<span
					className={
						row.status === "complete"
							? `${listMarks.nowrap} ${classes.statusComplete}`
							: listMarks.nowrap
					}
				>
					{t(`pages.evaluate.statusWord.${row.status}`)}
				</span>
			),
		},
		{
			id: "details",
			title: t("pages.evaluate.columns.details"),
			width: 64,
			sortable: false,
			render: (row) => (
				<ListIconButton
					label={t("pages.evaluate.openModel", { name: row.displayName })}
					onClick={() => {
						onOpen(row.id);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</ListIconButton>
			),
		},
	];
};

const toggleId = (ids: readonly string[], id: string): string[] => {
	if (ids.includes(id)) {
		return ids.filter((item) => item !== id);
	}
	return [...ids, id];
};
