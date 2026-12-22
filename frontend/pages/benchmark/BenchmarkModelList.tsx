import { ArrowUpRight } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { ListScroll } from "../../components/ListScroll.tsx";
import classes from "./benchmark.module.css";
import type { ModelLine, ModelSortKey, SortDirection } from "./formatRun.ts";
import { SortHeader } from "./SortHeader.tsx";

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

	return (
		<div className={classes.tableWrap}>
			<table className={`${classes.table} ${classes.modelTable}`}>
				<ModelColumns />
				<thead>
					<tr>
						<th scope="col" className={classes.checkCell}>
							<span className={classes.srOnly}>
								{t("pages.benchmark.select")}
							</span>
						</th>
						<SortHeader
							label={t("pages.benchmark.columns.model")}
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
						<th scope="col" className={classes.detailCell}>
							{t("pages.benchmark.columns.details")}
						</th>
					</tr>
				</thead>
			</table>
			<ListScroll className={classes.tableBody}>
				<table className={`${classes.table} ${classes.modelTable}`}>
					<ModelColumns />
					<tbody>
						{models.map((model) => (
							<ModelRow
								key={model.id}
								model={model}
								checked={selected.has(model.key)}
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

const ModelRow = ({
	model,
	checked,
	onToggle,
	onOpen,
}: {
	model: ModelLine;
	checked: boolean;
	onToggle: (modelKey: string) => void;
	onOpen: (modelId: string) => void;
}) => {
	const { t } = useTranslation();
	const rowClass = checked
		? `${classes.row} ${classes.clickable} ${classes.selected}`
		: `${classes.row} ${classes.clickable}`;
	const iconClass = checked
		? `${classes.iconButton} ${classes.selectedIcon}`
		: classes.iconButton;

	const handleRowClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (target.closest("button, input, a")) {
			return;
		}
		onToggle(model.key);
	};

	const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onOpen(model.id);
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
					aria-label={t("pages.benchmark.selectModel", {
						name: model.displayName,
					})}
					onChange={() => {
						onToggle(model.key);
					}}
				/>
			</td>
			<td>
				<div className={classes.name}>{model.displayName}</div>
			</td>
			<td className={classes.statusWord}>
				{t(`pages.benchmark.statusWord.${model.status}`)}
			</td>
			<td className={classes.detailCell}>
				<button
					type="button"
					className={iconClass}
					title={t("pages.benchmark.openModel", { name: model.displayName })}
					aria-label={t("pages.benchmark.openModel", {
						name: model.displayName,
					})}
					onClick={handleOpen}
				>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</button>
			</td>
		</tr>
	);
};
