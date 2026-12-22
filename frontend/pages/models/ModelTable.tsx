import { ArrowUpRight, Pin } from "lucide-react";
import {
	type KeyboardEvent,
	type MouseEvent,
	type ReactNode,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import type { ModelView } from "shared/types";
import { ListScroll } from "../../components/ListScroll.tsx";
import {
	formatParamsTable,
	formatParamsTotal,
	formatSize,
	type ModelSortColumn,
	sortModelRows,
} from "./formatModel.ts";
import classes from "./models.module.css";

interface ModelTableProps {
	models: ModelView[];
	showKeys: boolean;
	showActive: boolean;
	selectedIds: ReadonlySet<string>;
	onSelect: ((model: ModelView, additive: boolean) => void) | null;
	onOpen: ((model: ModelView) => void) | null;
	pinnedKeys?: ReadonlySet<string>;
	onTogglePin?: (model: ModelView) => void;
	sortColumn?: ModelSortColumn;
	ascending?: boolean;
	onSortState?: (column: ModelSortColumn, ascending: boolean) => void;
}

export const ModelTable = ({
	models,
	showKeys,
	showActive,
	selectedIds,
	onSelect,
	onOpen,
	pinnedKeys,
	onTogglePin,
	sortColumn: sortColumnProp,
	ascending: ascendingProp,
	onSortState,
}: ModelTableProps) => {
	const { t } = useTranslation();
	const [storedColumn, setStoredColumn] = useState<ModelSortColumn>("params");
	const [storedAscending, setStoredAscending] = useState(false);
	const sortColumn = onSortState ? (sortColumnProp ?? "params") : storedColumn;
	const ascending = onSortState ? (ascendingProp ?? false) : storedAscending;

	useEffect(() => {
		if (showActive || sortColumn !== "active") {
			return;
		}
		if (onSortState) {
			onSortState("params", false);
			return;
		}
		setStoredColumn("params");
		setStoredAscending(false);
	}, [showActive, sortColumn, onSortState]);

	const sorted = useMemo(() => {
		return sortModelRows(models, sortColumn, ascending);
	}, [models, sortColumn, ascending]);

	const handleSort = (column: ModelSortColumn): void => {
		const next = nextSort(column, sortColumn, ascending);
		if (onSortState) {
			onSortState(next.column, next.ascending);
			return;
		}
		setStoredColumn(next.column);
		setStoredAscending(next.ascending);
	};

	const columns: { id: ModelSortColumn; label: string; col?: string }[] = [
		{ id: "name", label: t("pages.models.columns.name") },
		{
			id: "architecture",
			label: t("pages.models.columns.architecture"),
			col: classes.colArchitecture,
		},
		{
			id: "params",
			label: t("pages.models.columns.params"),
			col: classes.colParams,
		},
		{
			id: "total",
			label: t("pages.models.columns.total"),
			col: classes.colTotal,
		},
		{
			id: "quant",
			label: t("pages.models.columns.quant"),
			col: classes.colQuant,
		},
		{ id: "size", label: t("pages.models.columns.size"), col: classes.colSize },
		{
			id: "publisher",
			label: t("pages.models.columns.publisher"),
			col: classes.colPublisher,
		},
	];
	if (showActive) {
		columns.push({
			id: "active",
			label: t("pages.models.columns.active"),
			col: classes.colActive,
		});
	}

	const columnGroup = (): ReactNode => (
		<colgroup>
			{columns.map((column) => (
				<col key={column.id} className={column.col} />
			))}
			{onTogglePin ? <col className={classes.colAction} /> : null}
			{onOpen ? <col className={classes.colAction} /> : null}
		</colgroup>
	);

	const header = (
		<thead>
			<tr>
				{columns.map((column) => (
					<SortHeader
						key={column.id}
						label={column.label}
						active={sortColumn === column.id}
						ascending={ascending}
						onSort={() => {
							handleSort(column.id);
						}}
					/>
				))}
				{onTogglePin ? (
					<th scope="col" className={classes.colAction}>
						{t("pages.models.columns.pin")}
					</th>
				) : null}
				{onOpen ? (
					<th scope="col" className={classes.colAction}>
						{t("pages.models.columns.details")}
					</th>
				) : null}
			</tr>
		</thead>
	);

	return (
		<div className={classes.tableWrap}>
			<table className={classes.table}>
				{columnGroup()}
				{header}
			</table>
			<ListScroll className={classes.tableBody}>
				<table className={classes.table}>
					{columnGroup()}
					<tbody>
						{sorted.map((model) => {
							const selected = selectedIds.has(model.id);
							const name = model.displayName || model.key;
							const rowClass = rowClassName(selected, onSelect !== null);
							const handleClick = (
								event: MouseEvent<HTMLTableRowElement>,
							): void => {
								if (event.detail > 1) {
									return;
								}
								const target = event.target;
								if (
									target instanceof Element &&
									target.closest("button, a, input")
								) {
									return;
								}
								onSelect?.(model, event.metaKey || event.ctrlKey);
							};
							const handleDoubleClick = (): void => {
								onOpen?.(model);
							};
							const handleKeyDown = (
								event: KeyboardEvent<HTMLTableRowElement>,
							): void => {
								if (event.key === "Enter" && onSelect) {
									onSelect(model, false);
								}
							};
							const handleOpenClick = (
								event: MouseEvent<HTMLButtonElement>,
							): void => {
								event.stopPropagation();
								onOpen?.(model);
							};
							const pinned = pinnedKeys?.has(model.key) ?? false;
							const handlePinClick = (
								event: MouseEvent<HTMLButtonElement>,
							): void => {
								event.stopPropagation();
								onTogglePin?.(model);
							};
							const handlePinDoubleClick = (
								event: MouseEvent<HTMLButtonElement>,
							): void => {
								event.stopPropagation();
							};
							const pinClass = pinned
								? `${classes.iconButton} ${classes.pinnedIcon}`
								: classes.iconButton;
							const pinLabel = pinned
								? t("pages.models.unpin", { name })
								: t("pages.models.pin", { name });
							const activeCell = model.active
								? t("pages.models.activeYes")
								: "";

							return (
								<tr
									key={model.id}
									className={rowClass}
									aria-selected={selected || undefined}
									tabIndex={onSelect ? 0 : undefined}
									onClick={onSelect ? handleClick : undefined}
									onDoubleClick={onOpen ? handleDoubleClick : undefined}
									onKeyDown={onSelect ? handleKeyDown : undefined}
								>
									<td>
										<div className={classes.name}>{name}</div>
										{showKeys ? (
											<div className={classes.key}>{model.key}</div>
										) : null}
									</td>
									<td>{model.architecture ?? ""}</td>
									<td className={classes.numeric}>
										{formatParamsTable(model.params)}
									</td>
									<td className={classes.numeric}>
										{formatParamsTotal(model.paramsNumber)}
									</td>
									<td>{model.quant ?? ""}</td>
									<td className={classes.numeric}>
										{formatSize(model.sizeGb)}
									</td>
									<td>{model.publisher ?? ""}</td>
									{showActive ? <td>{activeCell}</td> : null}
									{onTogglePin ? (
										<td className={classes.colAction}>
											<button
												type="button"
												className={pinClass}
												disabled={!model.active}
												aria-pressed={pinned}
												aria-label={pinLabel}
												title={pinLabel}
												onClick={handlePinClick}
												onDoubleClick={handlePinDoubleClick}
											>
												<Pin
													size={14}
													strokeWidth={1.65}
													fill={pinned ? "currentColor" : "none"}
													aria-hidden
												/>
											</button>
										</td>
									) : null}
									{onOpen ? (
										<td className={classes.colAction}>
											<button
												type="button"
												className={`${classes.iconButton} ${selected ? classes.selectedIcon : ""}`}
												aria-label={t("pages.models.openDetails", { name })}
												title={t("pages.models.openFull")}
												onClick={handleOpenClick}
											>
												<ArrowUpRight
													size={14}
													strokeWidth={1.65}
													aria-hidden
												/>
											</button>
										</td>
									) : null}
								</tr>
							);
						})}
					</tbody>
				</table>
			</ListScroll>
		</div>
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
	const ariaSort = active ? (ascending ? "ascending" : "descending") : "none";
	return (
		<th scope="col" aria-sort={ariaSort}>
			<button type="button" className={classes.sort} onClick={onSort}>
				{label}
			</button>
		</th>
	);
};

const countsByParams = (column: ModelSortColumn): boolean => {
	return column === "params" || column === "total";
};

const nextSort = (
	column: ModelSortColumn,
	currentColumn: ModelSortColumn,
	currentAscending: boolean,
): { column: ModelSortColumn; ascending: boolean } => {
	if (sameCountSort(currentColumn, column)) {
		if (currentColumn === column) {
			return { column, ascending: !currentAscending };
		}
		return { column, ascending: currentAscending };
	}
	if (currentColumn === column) {
		return { column, ascending: !currentAscending };
	}
	return { column, ascending: !countsByParams(column) };
};

const sameCountSort = (
	current: ModelSortColumn,
	next: ModelSortColumn,
): boolean => {
	return countsByParams(current) && countsByParams(next);
};

const rowClassName = (selected: boolean, clickable: boolean): string => {
	const names = [classes.row];
	if (clickable) {
		names.push(classes.clickable);
	}
	if (selected) {
		names.push(classes.selected);
	}
	return names.join(" ");
};
