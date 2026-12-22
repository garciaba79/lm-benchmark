import { ArrowUpRight, Pin, RotateCcw } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ScenarioListItem } from "shared/types";
import { ListScroll } from "../../components/ListScroll.tsx";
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
	return (
		<div className={classes.tableWrap}>
			<table className={classes.table}>
				<ScenarioColumns inactive={inactive} />
				<ScenarioHead
					inactive={inactive}
					sortKey={sortKey}
					sortDirection={sortDirection}
					onSort={onSort}
				/>
			</table>
			<ListScroll className={classes.tableBody}>
				<table className={classes.table}>
					<ScenarioColumns inactive={inactive} />
					<tbody>
						{scenarios.map((scenario) => {
							return (
								<ScenarioRow
									key={scenario.id}
									scenario={scenario}
									inactive={inactive}
									pinned={pinnedKeys.has(scenario.scenario)}
									writesEnabled={writesEnabled}
									selected={selectedIds.has(scenario.id)}
									onSelect={onSelect}
									onOpen={onOpen}
									onTogglePin={onTogglePin}
									onRestore={onRestore}
								/>
							);
						})}
					</tbody>
				</table>
			</ListScroll>
		</div>
	);
};

const ScenarioColumns = ({ inactive }: { inactive: boolean }) => {
	return (
		<colgroup>
			<col className={classes.colScenario} />
			<col className={classes.colDescription} />
			<col className={classes.colQuestions} />
			{inactive ? null : <col className={classes.colResults} />}
			{inactive ? null : <col className={classes.colEvaluation} />}
			{inactive ? <col className={classes.colStatus} /> : null}
			<col className={classes.colAction} />
			<col className={classes.colAction} />
		</colgroup>
	);
};

const ScenarioHead = ({
	inactive,
	sortKey,
	sortDirection,
	onSort,
}: {
	inactive: boolean;
	sortKey: ScenarioSortKey;
	sortDirection: SortDirection;
	onSort: (key: ScenarioSortKey) => void;
}) => {
	const { t } = useTranslation();

	return (
		<thead>
			<tr>
				<SortHeader
					label={t("pages.scenarios.columns.scenario")}
					column="name"
					className={classes.colScenario}
					sortKey={sortKey}
					sortDirection={sortDirection}
					onSort={onSort}
				/>
				<SortHeader
					label={t("pages.scenarios.columns.description")}
					column="description"
					className={classes.colDescription}
					sortKey={sortKey}
					sortDirection={sortDirection}
					onSort={onSort}
				/>
				<SortHeader
					label={t("pages.scenarios.columns.questions")}
					column="questions"
					className={classes.colQuestions}
					sortKey={sortKey}
					sortDirection={sortDirection}
					onSort={onSort}
				/>
				{inactive ? null : (
					<SortHeader
						label={t("pages.scenarios.columns.results")}
						column="results"
						className={classes.colResults}
						sortKey={sortKey}
						sortDirection={sortDirection}
						onSort={onSort}
					/>
				)}
				{inactive ? null : (
					<SortHeader
						label={t("pages.scenarios.columns.evaluation")}
						column="evaluation"
						className={classes.colEvaluation}
						sortKey={sortKey}
						sortDirection={sortDirection}
						onSort={onSort}
					/>
				)}
				{inactive ? (
					<SortHeader
						label={t("pages.scenarios.columns.status")}
						column="status"
						className={classes.colStatus}
						sortKey={sortKey}
						sortDirection={sortDirection}
						onSort={onSort}
					/>
				) : null}
				{inactive ? (
					<th scope="col" className={classes.colAction}>
						{t("pages.scenarios.columns.restore")}
					</th>
				) : (
					<th scope="col" className={classes.colAction}>
						{t("pages.scenarios.columns.pin")}
					</th>
				)}
				<th scope="col" className={classes.colAction}>
					{t("pages.scenarios.columns.details")}
				</th>
			</tr>
		</thead>
	);
};

const SortHeader = ({
	label,
	column,
	className,
	sortKey,
	sortDirection,
	onSort,
}: {
	label: string;
	column: ScenarioSortKey;
	className?: string;
	sortKey: ScenarioSortKey;
	sortDirection: SortDirection;
	onSort: (key: ScenarioSortKey) => void;
}) => {
	const active = sortKey === column;
	const ariaSort = active
		? sortDirection === "asc"
			? "ascending"
			: "descending"
		: "none";

	return (
		<th scope="col" className={className} aria-sort={ariaSort}>
			<button
				type="button"
				className={classes.sortButton}
				onClick={() => {
					onSort(column);
				}}
			>
				{label}
			</button>
		</th>
	);
};

const ScenarioRow = ({
	scenario,
	inactive,
	pinned,
	writesEnabled,
	selected,
	onSelect,
	onOpen,
	onTogglePin,
	onRestore,
}: {
	scenario: ScenarioListItem;
	inactive: boolean;
	pinned: boolean;
	writesEnabled: boolean;
	selected: boolean;
	onSelect: (scenario: ScenarioListItem, additive: boolean) => void;
	onOpen: (scenario: ScenarioListItem) => void;
	onTogglePin: (scenario: ScenarioListItem) => void;
	onRestore: (scenario: ScenarioListItem) => void;
}) => {
	const { t } = useTranslation();
	const pinClass = pinned
		? `${classes.iconButton} ${classes.pinnedIcon}`
		: classes.iconButton;

	const handleClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		if (event.detail > 1) {
			return;
		}
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (target.closest("button, a, input")) {
			return;
		}
		onSelect(scenario, event.metaKey || event.ctrlKey);
	};

	const handleDoubleClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (target.closest("button, a, input")) {
			return;
		}
		onOpen(scenario);
	};

	const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onOpen(scenario);
	};

	const handlePin = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onTogglePin(scenario);
	};

	const handleRestore = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onRestore(scenario);
	};

	return (
		<tr
			className={rowClassName(selected)}
			aria-selected={selected || undefined}
			onClick={handleClick}
			onDoubleClick={handleDoubleClick}
		>
			<td className={classes.colScenario}>
				<div className={classes.name}>{scenario.name}</div>
				<div className={classes.path}>{scenario.path}</div>
			</td>
			<td className={`${classes.summary} ${classes.colDescription}`}>
				{scenario.description}
			</td>
			<td className={classes.numeric}>{scenario.questionCount}</td>
			{inactive ? null : (
				<td className={classes.numeric}>
					{t("pages.scenarios.resultsCount", {
						count: scenario.resultCount,
						total: scenario.activeModelCount,
					})}
				</td>
			)}
			{inactive ? null : (
				<td
					className={
						scenario.evaluation === "complete"
							? classes.evalComplete
							: undefined
					}
				>
					{t(`pages.scenarios.evaluationStatus.${scenario.evaluation}`)}
				</td>
			)}
			{inactive ? (
				<td
					className={
						scenario.active ? classes.statusActive : classes.statusInactive
					}
				>
					{scenario.active
						? t("pages.scenarios.statusActive")
						: t("pages.scenarios.inactiveStatus")}
				</td>
			) : null}
			<td className={classes.colAction}>
				{inactive ? (
					<button
						type="button"
						className={classes.iconButton}
						disabled={!writesEnabled || scenario.active}
						title={t("pages.scenarios.restore")}
						aria-label={t("pages.scenarios.restoreNamed", {
							name: scenario.name,
						})}
						onClick={handleRestore}
						onDoubleClick={(event) => {
							event.stopPropagation();
						}}
					>
						<RotateCcw size={14} strokeWidth={1.65} aria-hidden />
					</button>
				) : (
					<button
						type="button"
						className={pinClass}
						disabled={!writesEnabled}
						title={
							pinned
								? t("pages.scenarios.unpin", { name: scenario.name })
								: t("pages.scenarios.pin", { name: scenario.name })
						}
						aria-label={
							pinned
								? t("pages.scenarios.unpin", { name: scenario.name })
								: t("pages.scenarios.pin", { name: scenario.name })
						}
						aria-pressed={pinned}
						onClick={handlePin}
						onDoubleClick={(event) => {
							event.stopPropagation();
						}}
					>
						<Pin size={14} strokeWidth={1.65} aria-hidden />
					</button>
				)}
			</td>
			<td className={classes.colAction}>
				<button
					type="button"
					className={classes.iconButton}
					title={t("pages.scenarios.open")}
					aria-label={t("pages.scenarios.openNamed", { name: scenario.name })}
					onClick={handleOpen}
					onDoubleClick={(event) => {
						event.stopPropagation();
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</button>
			</td>
		</tr>
	);
};

const rowClassName = (selected: boolean): string => {
	const names = [classes.row, classes.clickable];
	if (selected) {
		names.push(classes.selected);
	}
	return names.join(" ");
};
