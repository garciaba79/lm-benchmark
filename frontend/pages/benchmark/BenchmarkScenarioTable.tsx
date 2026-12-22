import { ArrowUpRight } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { ListScroll } from "../../components/ListScroll.tsx";
import classes from "./benchmark.module.css";
import type {
	ScenarioLine,
	ScenarioSortKey,
	SortDirection,
} from "./formatRun.ts";
import { formatLastRun } from "./formatRun.ts";
import { SortHeader } from "./SortHeader.tsx";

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

	return (
		<div className={classes.tableWrap}>
			<table className={classes.table}>
				<ScenarioColumns />
				<thead>
					<tr>
						<th scope="col" className={classes.checkCell}>
							<span className={classes.srOnly}>
								{t("pages.benchmark.select")}
							</span>
						</th>
						<SortHeader
							label={t("pages.benchmark.columns.scenario")}
							active={sortKey === "name"}
							direction={sortDirection}
							onSort={() => {
								onSort("name");
							}}
						/>
						<SortHeader
							label={t("pages.benchmark.columns.status")}
							active={sortKey === "status"}
							direction={sortDirection}
							onSort={() => {
								onSort("status");
							}}
						/>
						<SortHeader
							label={t("pages.benchmark.columns.description")}
							active={sortKey === "description"}
							direction={sortDirection}
							onSort={() => {
								onSort("description");
							}}
						/>
						<SortHeader
							label={t("pages.benchmark.columns.lastRun")}
							active={sortKey === "lastRun"}
							direction={sortDirection}
							onSort={() => {
								onSort("lastRun");
							}}
						/>
						<th scope="col" className={classes.detailCell}>
							{t("pages.benchmark.columns.details")}
						</th>
					</tr>
				</thead>
			</table>
			<ListScroll className={classes.tableBody}>
				<table className={classes.table}>
					<ScenarioColumns />
					<tbody>
						{scenarios.map((scenario) => (
							<ScenarioRow
								key={scenario.id}
								scenario={scenario}
								checked={selected.has(scenario.scenario)}
								now={now}
								onToggle={onToggle}
								onOpen={onOpen}
							/>
						))}
					</tbody>
				</table>
			</ListScroll>
		</div>
	);
};

const ScenarioColumns = () => {
	return (
		<colgroup>
			<col className={classes.checkCol} />
			<col className={classes.nameCol} />
			<col className={classes.statusCol} />
			<col />
			<col className={classes.timeCol} />
			<col className={classes.detailCol} />
		</colgroup>
	);
};

const ScenarioRow = ({
	scenario,
	checked,
	now,
	onToggle,
	onOpen,
}: {
	scenario: ScenarioLine;
	checked: boolean;
	now: number;
	onToggle: (scenarioId: string) => void;
	onOpen: (scenarioId: string) => void;
}) => {
	const { t } = useTranslation();
	const rowClass = checked
		? `${classes.row} ${classes.clickable} ${classes.selected}`
		: `${classes.row} ${classes.clickable}`;
	const iconClass = checked
		? `${classes.iconButton} ${classes.selectedIcon}`
		: classes.iconButton;
	const lastRunClass = scenario.lastRun
		? classes.numeric
		: `${classes.numeric} ${classes.muted}`;

	const handleRowClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (target.closest("button, input, a")) {
			return;
		}
		onToggle(scenario.scenario);
	};

	const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onOpen(scenario.id);
	};

	return (
		<tr
			className={rowClass}
			aria-selected={checked || undefined}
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
			<td>
				<div className={classes.name}>{scenario.name}</div>
			</td>
			<td className={classes.statusWord}>
				{t(`pages.benchmark.statusWord.${scenario.status}`)}
			</td>
			<td className={classes.description}>{scenario.description}</td>
			<td className={lastRunClass}>
				{formatLastRun(scenario.lastRun, now, t)}
			</td>
			<td className={classes.detailCell}>
				<button
					type="button"
					className={iconClass}
					title={t("pages.benchmark.openScenario", { name: scenario.name })}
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
};
