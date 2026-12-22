import type { CSSProperties, ReactNode } from "react";

export type ListAlign = "left" | "center" | "right";

export type ListVerticalAlign = "top" | "center" | "bottom";

/** none draws no selection. single keeps one row. multiple can keep several. */
export type ListSelection = "none" | "single" | "multiple";

export type ListSelectSource = "click" | "checkbox" | "keyboard";

export interface ListCellContext {
	selected: boolean;
	focused: boolean;
	index: number;
}

export interface ListColumn<Row> {
	id: string;
	title: string;
	/** Pixel number or any CSS width. Omitted columns share the remaining space. */
	width?: number | string;
	/** Defaults to center. */
	align?: ListAlign;
	/** Defaults to center. */
	verticalAlign?: ListVerticalAlign;
	/** Header tooltip. */
	hint?: string;
	/** A header sorts only when the list has onSort and this is not false. */
	sortable?: boolean;
	render: (row: Row, cell: ListCellContext) => ReactNode;
}

export interface ListSelectEvent<Row> {
	row: Row;
	id: string;
	index: number;
	/** True when the gesture adds or removes that row instead of replacing the selection. */
	additive: boolean;
	source: ListSelectSource;
}

export interface ListProps<Row> {
	rows: readonly Row[];
	columns: readonly ListColumn<Row>[];
	rowId: (row: Row) => string;
	/** Accessible name for the list. The page keeps its own heading. */
	title?: string;
	/** Width of the list. Defaults to the full width of its parent. */
	width?: number | string;
	selection?: ListSelection;
	selectedIds?: ReadonlySet<string>;
	/**
	 * A plain click toggles the row. Leave this off when a click replaces the
	 * selection and Ctrl or Cmd click adds or removes a row.
	 */
	toggleOnClick?: boolean;
	/** First column. Used by lists whose job is picking several rows. */
	showCheckbox?: boolean;
	/** Second column, or the first when the checkbox is hidden. Numbers start at 1. */
	showRowNumber?: boolean;
	/**
	 * Keyboard focus paints the focus background. The native blue outline stays off.
	 * Models leave this off so the arrow keys do not mark a row.
	 */
	enableFocusBorders?: boolean;
	/** Arrow keys move focus. Space toggles the focused row. */
	enableKeyboardSelection?: boolean;
	sortColumn?: string | null;
	sortDirection?: "asc" | "desc";
	onSort?: (columnId: string) => void;
	onSelect?: (event: ListSelectEvent<Row>) => void;
	/** Double-click on the row, outside buttons and links. */
	onActivate?: (row: Row) => void;
	/** Spoken name for the checkbox. Falls back to the row number. */
	rowLabel?: (row: Row) => string;
	className?: string;
	style?: CSSProperties;
}
