import type { TFunction } from "i18next";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import check from "../check.module.css";
import { ListScroll } from "../ListScroll.tsx";
import classes from "./List.module.css";
import { ListSelectionHelp } from "./ListSelectionHelp.tsx";
import type {
	ListAlign,
	ListColumn,
	ListProps,
	ListSelectSource,
	ListVerticalAlign,
} from "./types.ts";
import { useListFocus } from "./useListFocus.ts";

const checkColumnId = "__check";
const numberColumnId = "__number";

interface Slot<Row> {
	id: string;
	title: string;
	width?: string;
	align: ListAlign;
	vertical: CSSProperties["verticalAlign"];
	hint?: string;
	sortable: boolean;
	srOnly: boolean;
	gutter: boolean;
	kind: "check" | "number" | "data";
	column?: ListColumn<Row>;
}

export const List = <Row,>({
	rows,
	columns,
	rowId,
	title,
	width,
	selection = "none",
	selectedIds,
	toggleOnClick = false,
	showCheckbox = false,
	showRowNumber = false,
	enableFocusBorders = false,
	enableKeyboardSelection = false,
	sortColumn,
	sortDirection,
	onSort,
	onSelect,
	onActivate,
	rowLabel,
	className,
	style,
}: ListProps<Row>) => {
	const { t } = useTranslation();
	const keyboard = enableKeyboardSelection && selection !== "none";
	const checkbox = showCheckbox && selection !== "none";
	const visibleIds = rows.map((row) => rowId(row));
	const focus = useListFocus(visibleIds, keyboard, (id) => {
		emitToggle(rows, rowId, id, selection, onSelect);
	});

	const slots = buildSlots(
		columns,
		checkbox,
		showRowNumber,
		Boolean(onSort),
		t,
	);

	const listClass = className ? `${classes.list} ${className}` : classes.list;
	const listStyle = listBoxStyle(width, style);
	const clickable = selection !== "none" || Boolean(onActivate);

	return (
		<section className={listClass} style={listStyle} aria-label={title}>
			<table className={classes.table}>
				<ColumnGroup slots={slots} />
				<thead>
					<tr>
						{slots.map((slot) => (
							<HeaderCell
								key={slot.id}
								slot={slot}
								sortColumn={sortColumn}
								sortDirection={sortDirection}
								onSort={onSort}
							/>
						))}
					</tr>
				</thead>
			</table>
			<ListScroll className={classes.body}>
				<table className={classes.table}>
					<ColumnGroup slots={slots} />
					<tbody
						ref={focus.setBody}
						tabIndex={keyboard && rows.length > 0 ? 0 : undefined}
						onKeyDown={focus.onKeyDown}
						onFocus={focus.onFocus}
						onBlur={focus.onBlur}
					>
						{rows.map((row, index) => {
							const id = rowId(row);
							return (
								<ListRow
									key={id}
									row={row}
									id={id}
									index={index}
									slots={slots}
									selected={selectedIds?.has(id) ?? false}
									focused={enableFocusBorders && focus.focusId === id}
									clickable={clickable}
									selection={selection}
									toggleOnClick={toggleOnClick}
									rowLabel={rowLabel}
									onSelect={onSelect}
									onActivate={onActivate}
									onArm={focus.armFocus}
									onFocusRow={focus.focusRow}
								/>
							);
						})}
					</tbody>
				</table>
			</ListScroll>
		</section>
	);
};

const emitToggle = <Row,>(
	rows: readonly Row[],
	rowId: (row: Row) => string,
	id: string,
	selection: ListProps<Row>["selection"],
	onSelect: ListProps<Row>["onSelect"],
): void => {
	if (!onSelect || selection === "none") {
		return;
	}
	const index = rows.findIndex((row) => rowId(row) === id);
	const row = rows[index];
	if (!row || index < 0) {
		return;
	}
	onSelect({
		row,
		id,
		index,
		additive: selection !== "single",
		source: "keyboard",
	});
};

const buildSlots = <Row,>(
	columns: readonly ListColumn<Row>[],
	checkbox: boolean,
	showRowNumber: boolean,
	canSort: boolean,
	t: TFunction,
): Slot<Row>[] => {
	const slots: Slot<Row>[] = [];
	if (checkbox) {
		slots.push({
			id: checkColumnId,
			title: t("list.select"),
			width: "40px",
			align: "center",
			vertical: "middle",
			sortable: false,
			srOnly: true,
			gutter: true,
			kind: "check",
		});
	}
	if (showRowNumber) {
		slots.push({
			id: numberColumnId,
			title: "#",
			width: "48px",
			align: "center",
			vertical: "middle",
			sortable: false,
			srOnly: false,
			gutter: false,
			kind: "number",
		});
	}
	for (const column of columns) {
		slots.push({
			id: column.id,
			title: column.title,
			width: cssWidth(column.width),
			align: column.align ?? "center",
			vertical: cssVertical(column.verticalAlign),
			hint: column.hint,
			sortable: canSort && column.sortable !== false,
			srOnly: false,
			gutter: false,
			kind: "data",
			column,
		});
	}
	return slots;
};

const ColumnGroup = <Row,>({ slots }: { slots: readonly Slot<Row>[] }) => {
	return (
		<colgroup>
			{slots.map((slot) => (
				<col
					key={slot.id}
					style={slot.width ? { width: slot.width } : undefined}
				/>
			))}
		</colgroup>
	);
};

const HeaderCell = <Row,>({
	slot,
	sortColumn,
	sortDirection,
	onSort,
}: {
	slot: Slot<Row>;
	sortColumn?: string | null;
	sortDirection?: "asc" | "desc";
	onSort?: (columnId: string) => void;
}) => {
	const style = cellStyle(slot.align, "middle", slot.width);
	if (slot.kind === "check") {
		return (
			<th scope="col" className={classes.checkHead} style={style}>
				<span className={classes.srOnly}>{slot.title}</span>
				<span className={classes.checkHelp}>
					<ListSelectionHelp />
				</span>
			</th>
		);
	}
	const className = slot.gutter ? classes.gutter : undefined;
	if (!slot.sortable || !onSort) {
		return (
			<th scope="col" className={className} style={style} title={slot.hint}>
				{slot.srOnly ? (
					<span className={classes.srOnly}>{slot.title}</span>
				) : (
					slot.title
				)}
			</th>
		);
	}
	const active = sortColumn === slot.id;
	const handleSort = (): void => {
		onSort(slot.id);
	};
	return (
		<th
			scope="col"
			className={className}
			style={style}
			title={slot.hint}
			aria-sort={sortState(active, sortDirection)}
		>
			<button type="button" className={classes.sort} onClick={handleSort}>
				{slot.title}
			</button>
		</th>
	);
};

interface ListRowProps<Row> {
	row: Row;
	id: string;
	index: number;
	slots: readonly Slot<Row>[];
	selected: boolean;
	focused: boolean;
	clickable: boolean;
	selection: NonNullable<ListProps<Row>["selection"]>;
	toggleOnClick: boolean;
	rowLabel?: (row: Row) => string;
	onSelect?: ListProps<Row>["onSelect"];
	onActivate?: (row: Row) => void;
	onArm: (id: string) => void;
	onFocusRow: (id: string) => void;
}

const ListRow = <Row,>({
	row,
	id,
	index,
	slots,
	selected,
	focused,
	clickable,
	selection,
	toggleOnClick,
	rowLabel,
	onSelect,
	onActivate,
	onArm,
	onFocusRow,
}: ListRowProps<Row>) => {
	const { t } = useTranslation();
	const rowClass = rowClassName(selected, focused, clickable);
	const cell = { selected, focused, index };

	const emit = (source: ListSelectSource, additive: boolean): void => {
		if (!onSelect || selection === "none") {
			return;
		}
		onSelect({ row, id, index, additive, source });
	};

	const handleMouseDown = (event: MouseEvent<HTMLTableRowElement>): void => {
		if (event.button !== 0) {
			return;
		}
		const target = event.target;
		if (target instanceof Element && target.closest("a, button")) {
			return;
		}
		onArm(id);
	};

	const handleClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		if (event.detail > 1) {
			return;
		}
		if (isCheckboxTarget(event.target)) {
			onFocusRow(id);
			return;
		}
		if (isInteractiveTarget(event.target)) {
			return;
		}
		emit("click", clickAdditive(event, selection, toggleOnClick));
		onFocusRow(id);
	};

	const handleDoubleClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		if (!onActivate || isInteractiveTarget(event.target)) {
			return;
		}
		onActivate(row);
	};

	const handleCheck = (): void => {
		emit("checkbox", selection !== "single");
		onFocusRow(id);
	};

	const checkLabel = checkboxLabel(row, index, rowLabel, t);

	return (
		<tr
			className={rowClass}
			data-row-id={id}
			aria-selected={selection !== "none" && selected ? true : undefined}
			onMouseDown={handleMouseDown}
			onClick={clickable ? handleClick : undefined}
			onDoubleClick={onActivate ? handleDoubleClick : undefined}
		>
			{slots.map((slot) =>
				renderCell(slot, row, index, cell, selected, checkLabel, handleCheck),
			)}
		</tr>
	);
};

const renderCell = <Row,>(
	slot: Slot<Row>,
	row: Row,
	index: number,
	cell: { selected: boolean; focused: boolean; index: number },
	selected: boolean,
	checkLabel: string,
	onCheck: () => void,
): ReactNode => {
	const style = cellStyle(slot.align, slot.vertical, slot.width);
	if (slot.kind === "check") {
		return (
			<td key={slot.id} className={classes.gutter} style={style}>
				<input
					className={check.input}
					type="checkbox"
					checked={selected}
					aria-label={checkLabel}
					onChange={onCheck}
				/>
			</td>
		);
	}
	if (slot.kind === "number") {
		return (
			<td key={slot.id} className={classes.number} style={style}>
				{index + 1}
			</td>
		);
	}
	return (
		<td key={slot.id} style={style}>
			{slot.column?.render(row, cell)}
		</td>
	);
};

const clickAdditive = (
	event: MouseEvent,
	selection: NonNullable<ListProps<unknown>["selection"]>,
	toggleOnClick: boolean,
): boolean => {
	if (selection === "single" || selection === "none") {
		return false;
	}
	if (toggleOnClick) {
		return true;
	}
	return event.metaKey || event.ctrlKey;
};

const checkboxLabel = <Row,>(
	row: Row,
	index: number,
	rowLabel: ((row: Row) => string) | undefined,
	t: TFunction,
): string => {
	const name = rowLabel?.(row);
	if (name) {
		return t("list.selectNamed", { name });
	}
	return t("list.selectNumber", { number: index + 1 });
};

const rowClassName = (
	selected: boolean,
	focused: boolean,
	clickable: boolean,
): string => {
	const names = [classes.row];
	if (clickable) {
		names.push(classes.clickable);
	}
	if (selected) {
		names.push(classes.selected);
	}
	if (focused) {
		names.push(classes.focused);
	}
	return names.join(" ");
};

const cellStyle = (
	align: ListAlign,
	vertical: CSSProperties["verticalAlign"],
	width?: string,
): CSSProperties => {
	const style: CSSProperties = {
		textAlign: align,
		verticalAlign: vertical,
	};
	if (width) {
		style.width = width;
	}
	return style;
};

const listBoxStyle = (
	width: ListProps<unknown>["width"],
	style: CSSProperties | undefined,
): CSSProperties | undefined => {
	if (width === undefined && !style) {
		return undefined;
	}
	const next: CSSProperties = { ...style };
	if (typeof width === "number") {
		next.width = `${width}px`;
	} else if (width !== undefined) {
		next.width = width;
	}
	return next;
};

const cssWidth = (width: number | string | undefined): string | undefined => {
	if (width === undefined) {
		return undefined;
	}
	if (typeof width === "number") {
		return `${width}px`;
	}
	return width;
};

const cssVertical = (
	value: ListVerticalAlign | undefined,
): CSSProperties["verticalAlign"] => {
	if (value === "top") {
		return "top";
	}
	if (value === "bottom") {
		return "bottom";
	}
	return "middle";
};

const sortState = (
	active: boolean,
	direction: "asc" | "desc" | undefined,
): "ascending" | "descending" | "none" => {
	if (!active) {
		return "none";
	}
	if (direction === "asc") {
		return "ascending";
	}
	return "descending";
};

const isInteractiveTarget = (target: EventTarget | null): boolean => {
	if (!(target instanceof Element)) {
		return true;
	}
	return Boolean(target.closest("a, button, input, label"));
};

const isCheckboxTarget = (target: EventTarget | null): boolean => {
	if (!(target instanceof Element)) {
		return false;
	}
	return Boolean(target.closest("input"));
};
