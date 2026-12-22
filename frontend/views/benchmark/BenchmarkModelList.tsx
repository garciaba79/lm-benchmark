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
import type { ModelLine, ModelSortKey, SortDirection } from "./formatRun.ts";

interface BenchmarkModelListProps {
	models: ModelLine[];
	selected: ReadonlySet<string>;
	sortKey: ModelSortKey;
	sortDirection: SortDirection;
	onSort: (key: ModelSortKey) => void;
	onToggle: (modelKey: string) => void;
	onOpen: (modelId: string) => void;
}

export const BenchmarkModelList = ({
	models,
	selected,
	sortKey,
	sortDirection,
	onSort,
	onToggle,
	onOpen,
}: BenchmarkModelListProps) => {
	const { t } = useTranslation();
	const columns = useMemo(() => {
		return modelColumns(t, onOpen);
	}, [t, onOpen]);

	return (
		<List
			rows={models}
			columns={columns}
			rowId={(model) => model.key}
			title={t("pages.benchmark.modelSelection")}
			selection="multiple"
			selectedIds={selected}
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
				onToggle(event.id);
			}}
			rowLabel={(model) => model.displayName}
		/>
	);
};

const modelColumns = (
	t: TFunction,
	onOpen: (modelId: string) => void,
): ListColumn<ModelLine>[] => {
	return [
		{
			id: "name",
			title: t("pages.benchmark.columns.model"),
			align: "left",
			render: (model) => (
				<div className={listMarks.name}>{model.displayName}</div>
			),
		},
		{
			id: "status",
			title: t("pages.benchmark.columns.status"),
			width: 96,
			render: (model) => (
				<span className={listMarks.nowrap}>
					{t(`pages.benchmark.statusWord.${model.status}`)}
				</span>
			),
		},
		{
			id: "details",
			title: t("pages.benchmark.columns.details"),
			width: 68,
			sortable: false,
			render: (model, cell) => (
				<ListIconButton
					label={t("pages.benchmark.openModel", { name: model.displayName })}
					accent={cell.selected}
					onClick={() => {
						onOpen(model.id);
					}}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</ListIconButton>
			),
		},
	];
};
