import { ArrowUpRight, Search } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import check from "../../components/check.module.css";
import { ListScroll } from "../../components/ListScroll.tsx";
import { useListKeys } from "../../hooks/useListKeys.ts";
import { SortHeader } from "../benchmark/SortHeader.tsx";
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
	const visible = rows.map((row) => row.scenario);
	const keys = useListKeys(visible, (id) => {
		onChecked(toggleId(checked, id));
	});
	const checkedSet = new Set(checked);
	const allOn = visible.length > 0 && visible.every((id) => checkedSet.has(id));
	const noneOn = visible.every((id) => !checkedSet.has(id));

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
			<div className={classes.tableWrap}>
				<table className={classes.table}>
					<ScenarioColumns />
					<thead>
						<tr>
							<th scope="col" className={classes.checkCell}>
								<span className={classes.srOnly}>
									{t("pages.evaluate.select")}
								</span>
							</th>
							<SortHeader
								label={t("pages.evaluate.columns.scenario")}
								active={sortKey === "name"}
								direction={sortDirection}
								onSort={() => {
									onSort("name");
								}}
							/>
							<SortHeader
								label={t("pages.evaluate.columns.description")}
								active={sortKey === "description"}
								direction={sortDirection}
								onSort={() => {
									onSort("description");
								}}
							/>
							<SortHeader
								label={t("pages.evaluate.columns.status")}
								active={sortKey === "status"}
								direction={sortDirection}
								className={classes.statusHead}
								onSort={() => {
									onSort("status");
								}}
							/>
							<SortHeader
								label={t("pages.evaluate.columns.lastEvaluated")}
								active={sortKey === "lastEvaluated"}
								direction={sortDirection}
								className={classes.lastHead}
								onSort={() => {
									onSort("lastEvaluated");
								}}
							/>
							<th scope="col" className={classes.detailCell}>
								{t("pages.evaluate.columns.details")}
							</th>
						</tr>
					</thead>
				</table>
				<ListScroll className={classes.tableBody}>
					<table className={classes.table}>
						<ScenarioColumns />
						<tbody
							ref={keys.setBody}
							// biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys move focus inside this list
							tabIndex={0}
							onKeyDown={keys.onKeyDown}
							onFocus={keys.onFocus}
							onBlur={keys.onBlur}
						>
							{rows.map((row) => (
								<ScenarioRow
									key={row.id}
									row={row}
									checked={checkedSet.has(row.scenario)}
									focused={keys.focusId === row.scenario}
									now={now}
									onChecked={onChecked}
									checkedIds={checked}
									onOpen={onOpen}
									onArm={keys.armFocus}
									onFocusRow={keys.focusRow}
								/>
							))}
						</tbody>
					</table>
				</ListScroll>
			</div>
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
	const visible = rows.map((row) => row.key);
	const keys = useListKeys(visible, (id) => {
		onChecked(toggleId(checked, id));
	});
	const checkedSet = new Set(checked);
	const allOn = visible.length > 0 && visible.every((id) => checkedSet.has(id));
	const noneOn = visible.every((id) => !checkedSet.has(id));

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
			<div className={classes.tableWrap}>
				<table className={`${classes.table} ${classes.modelTable}`}>
					<ModelColumns />
					<thead>
						<tr>
							<th scope="col" className={classes.checkCell}>
								<span className={classes.srOnly}>
									{t("pages.evaluate.select")}
								</span>
							</th>
							<SortHeader
								label={t("pages.evaluate.columns.model")}
								active={sortKey === "name"}
								direction={sortDirection}
								onSort={() => {
									onSort("name");
								}}
							/>
							<SortHeader
								label={t("pages.evaluate.columns.status")}
								active={sortKey === "status"}
								direction={sortDirection}
								className={classes.statusHead}
								onSort={() => {
									onSort("status");
								}}
							/>
							<th scope="col" className={classes.detailCell}>
								{t("pages.evaluate.columns.details")}
							</th>
						</tr>
					</thead>
				</table>
				<ListScroll className={classes.tableBody}>
					<table className={`${classes.table} ${classes.modelTable}`}>
						<ModelColumns />
						<tbody
							ref={keys.setBody}
							// biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys move focus inside this list
							tabIndex={0}
							onKeyDown={keys.onKeyDown}
							onFocus={keys.onFocus}
							onBlur={keys.onBlur}
						>
							{rows.map((row) => (
								<ModelRow
									key={row.id}
									row={row}
									checked={checkedSet.has(row.key)}
									focused={keys.focusId === row.key}
									onChecked={onChecked}
									checkedIds={checked}
									onOpen={onOpen}
									onArm={keys.armFocus}
									onFocusRow={keys.focusRow}
								/>
							))}
						</tbody>
					</table>
				</ListScroll>
			</div>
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

const ScenarioColumns = () => {
	return (
		<colgroup>
			<col className={classes.checkCol} />
			<col className={classes.nameCol} />
			<col />
			<col className={classes.statusCol} />
			<col className={classes.timeCol} />
			<col className={classes.detailCol} />
		</colgroup>
	);
};

const ModelColumns = () => {
	return (
		<colgroup>
			<col className={classes.checkCol} />
			<col />
			<col className={classes.statusCol} />
			<col className={classes.detailCol} />
		</colgroup>
	);
};

const rowClass = (checked: boolean, focused: boolean): string => {
	const names = [classes.row, classes.clickable];
	if (checked) {
		names.push(classes.selected);
	}
	if (focused) {
		names.push(classes.focused);
	}
	return names.join(" ");
};

const ignoreClick = (event: MouseEvent<HTMLTableRowElement>): boolean => {
	const target = event.target;
	if (!(target instanceof HTMLElement)) {
		return true;
	}
	return Boolean(target.closest("a, button, input"));
};

const clickedBox = (event: MouseEvent<HTMLTableRowElement>): boolean => {
	const target = event.target;
	if (!(target instanceof Element)) {
		return false;
	}
	return Boolean(target.closest("input"));
};

const armRow = (
	event: MouseEvent<HTMLTableRowElement>,
	id: string,
	onArm: (id: string) => void,
): void => {
	if (event.button !== 0) {
		return;
	}
	const target = event.target;
	if (target instanceof Element && target.closest("a, button")) {
		return;
	}
	onArm(id);
};

interface ScenarioRowProps {
	row: ScenarioLine;
	checked: boolean;
	focused: boolean;
	now: number;
	checkedIds: readonly string[];
	onChecked: (next: string[]) => void;
	onOpen: (id: string) => void;
	onArm: (id: string) => void;
	onFocusRow: (id: string) => void;
}

const ScenarioRow = ({
	row,
	checked,
	focused,
	now,
	checkedIds,
	onChecked,
	onOpen,
	onArm,
	onFocusRow,
}: ScenarioRowProps) => {
	const { t } = useTranslation();

	const toggle = (): void => {
		onChecked(toggleId(checkedIds, row.scenario));
	};

	return (
		<tr
			className={rowClass(checked, focused)}
			data-row-id={row.scenario}
			onMouseDown={(event) => {
				armRow(event, row.scenario, onArm);
			}}
			onClick={(event) => {
				if (ignoreClick(event)) {
					if (clickedBox(event)) {
						onFocusRow(row.scenario);
					}
					return;
				}
				toggle();
				onFocusRow(row.scenario);
			}}
		>
			<td className={classes.checkCell}>
				<input
					type="checkbox"
					className={`${check.input} ${check.top}`}
					checked={checked}
					aria-label={t("pages.evaluate.selectScenario", { name: row.name })}
					onChange={toggle}
				/>
			</td>
			<td>
				<div className={classes.name}>{row.name}</div>
				<div className={classes.path}>{row.scenario}</div>
			</td>
			<td className={classes.desc}>{row.description}</td>
			<td
				className={
					row.status === "complete"
						? `${classes.statusWord} ${classes.statusComplete}`
						: classes.statusWord
				}
			>
				{t(`pages.evaluate.statusWord.${row.status}`)}
			</td>
			<td className={classes.numeric}>
				{formatLastEvaluated(row.lastEvaluated, now, t)}
			</td>
			<td className={classes.detailCell}>
				<button
					type="button"
					className={classes.iconButton}
					aria-label={t("pages.evaluate.openScenario", { name: row.name })}
					onClick={() => {
						onOpen(row.id);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</button>
			</td>
		</tr>
	);
};

interface ModelRowProps {
	row: ModelLine;
	checked: boolean;
	focused: boolean;
	checkedIds: readonly string[];
	onChecked: (next: string[]) => void;
	onOpen: (id: string) => void;
	onArm: (id: string) => void;
	onFocusRow: (id: string) => void;
}

const ModelRow = ({
	row,
	checked,
	focused,
	checkedIds,
	onChecked,
	onOpen,
	onArm,
	onFocusRow,
}: ModelRowProps) => {
	const { t } = useTranslation();

	const toggle = (): void => {
		onChecked(toggleId(checkedIds, row.key));
	};

	return (
		<tr
			className={rowClass(checked, focused)}
			data-row-id={row.key}
			onMouseDown={(event) => {
				armRow(event, row.key, onArm);
			}}
			onClick={(event) => {
				if (ignoreClick(event)) {
					if (clickedBox(event)) {
						onFocusRow(row.key);
					}
					return;
				}
				toggle();
				onFocusRow(row.key);
			}}
		>
			<td className={classes.checkCell}>
				<input
					type="checkbox"
					className={check.input}
					checked={checked}
					aria-label={t("pages.evaluate.selectModel", {
						name: row.displayName,
					})}
					onChange={toggle}
				/>
			</td>
			<td className={classes.name}>{row.displayName}</td>
			<td
				className={
					row.status === "complete"
						? `${classes.statusWord} ${classes.statusComplete}`
						: classes.statusWord
				}
			>
				{t(`pages.evaluate.statusWord.${row.status}`)}
			</td>
			<td className={classes.detailCell}>
				<button
					type="button"
					className={classes.iconButton}
					aria-label={t("pages.evaluate.openModel", { name: row.displayName })}
					onClick={() => {
						onOpen(row.id);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</button>
			</td>
		</tr>
	);
};

const toggleId = (ids: readonly string[], id: string): string[] => {
	if (ids.includes(id)) {
		return ids.filter((item) => item !== id);
	}
	return [...ids, id];
};
