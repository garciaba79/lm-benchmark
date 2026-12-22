import type { TFunction } from "i18next";
import { ArrowUpRight, Pin } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ModelView } from "shared/types";
import {
	List,
	type ListColumn,
	ListIconButton,
	listMarks,
} from "../../components/list/index.ts";
import {
	formatParamsTable,
	formatParamsTotal,
	formatSize,
	type ModelSortColumn,
	sortModelRows,
} from "./formatModel.ts";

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

	const columns = useMemo(() => {
		return modelColumns({
			t,
			showKeys,
			showActive,
			onOpen,
			pinnedKeys,
			onTogglePin,
		});
	}, [t, showKeys, showActive, onOpen, pinnedKeys, onTogglePin]);

	const handleSort = (columnId: string): void => {
		const next = nextSort(columnId as ModelSortColumn, sortColumn, ascending);
		if (onSortState) {
			onSortState(next.column, next.ascending);
			return;
		}
		setStoredColumn(next.column);
		setStoredAscending(next.ascending);
	};

	return (
		<List
			rows={sorted}
			columns={columns}
			rowId={(model) => model.id}
			title={t("pages.models.title")}
			selection={onSelect ? "multiple" : "none"}
			selectedIds={selectedIds}
			sortColumn={sortColumn}
			sortDirection={ascending ? "asc" : "desc"}
			onSort={handleSort}
			onSelect={
				onSelect
					? (event) => {
							onSelect(event.row, event.additive);
						}
					: undefined
			}
			onActivate={
				onOpen
					? (model) => {
							onOpen(model);
						}
					: undefined
			}
			rowLabel={(model) => model.displayName || model.key}
		/>
	);
};

const modelColumns = ({
	t,
	showKeys,
	showActive,
	onOpen,
	pinnedKeys,
	onTogglePin,
}: {
	t: TFunction;
	showKeys: boolean;
	showActive: boolean;
	onOpen: ((model: ModelView) => void) | null;
	pinnedKeys?: ReadonlySet<string>;
	onTogglePin?: (model: ModelView) => void;
}): ListColumn<ModelView>[] => {
	const columns: ListColumn<ModelView>[] = [
		{
			id: "name",
			title: t("pages.models.columns.name"),
			align: "left",
			render: (model) => {
				const name = model.displayName || model.key;
				return (
					<>
						<div className={listMarks.name}>{name}</div>
						{showKeys ? (
							<div className={listMarks.detail}>{model.key}</div>
						) : null}
					</>
				);
			},
		},
		{
			id: "architecture",
			title: t("pages.models.columns.architecture"),
			width: 120,
			render: (model) => model.architecture ?? "",
		},
		{
			id: "params",
			title: t("pages.models.columns.params"),
			width: 96,
			render: (model) => (
				<span className={listMarks.numeric}>
					{formatParamsTable(model.params)}
				</span>
			),
		},
		{
			id: "total",
			title: t("pages.models.columns.total"),
			width: 72,
			render: (model) => (
				<span className={listMarks.numeric}>
					{formatParamsTotal(model.paramsNumber)}
				</span>
			),
		},
		{
			id: "quant",
			title: t("pages.models.columns.quant"),
			width: 96,
			render: (model) => model.quant ?? "",
		},
		{
			id: "size",
			title: t("pages.models.columns.size"),
			width: 108,
			render: (model) => (
				<span className={listMarks.numeric}>{formatSize(model.sizeGb)}</span>
			),
		},
		{
			id: "publisher",
			title: t("pages.models.columns.publisher"),
			width: 160,
			render: (model) => model.publisher ?? "",
		},
	];
	if (showActive) {
		columns.push({
			id: "active",
			title: t("pages.models.columns.active"),
			width: 72,
			render: (model) => (model.active ? t("pages.models.activeYes") : ""),
		});
	}
	if (onTogglePin) {
		columns.push({
			id: "pin",
			title: t("pages.models.columns.pin"),
			width: 68,
			sortable: false,
			render: (model) => {
				const name = model.displayName || model.key;
				const pinned = pinnedKeys?.has(model.key) ?? false;
				const pinLabel = pinned
					? t("pages.models.unpin", { name })
					: t("pages.models.pin", { name });
				return (
					<ListIconButton
						label={pinLabel}
						pressed={pinned}
						accent={pinned}
						disabled={!model.active}
						onClick={() => {
							onTogglePin(model);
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
	}
	if (onOpen) {
		columns.push({
			id: "details",
			title: t("pages.models.columns.details"),
			width: 68,
			sortable: false,
			render: (model, cell) => {
				const name = model.displayName || model.key;
				return (
					<ListIconButton
						label={t("pages.models.openDetails", { name })}
						title={t("pages.models.openFull")}
						accent={cell.selected}
						onClick={() => {
							onOpen(model);
						}}
					>
						<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
					</ListIconButton>
				);
			},
		});
	}
	return columns;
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
