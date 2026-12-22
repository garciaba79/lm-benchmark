import { ArrowUpRight } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import check from "../../components/check.module.css";
import { ListScroll } from "../../components/ListScroll.tsx";
import { useListKeys } from "../../hooks/useListKeys.ts";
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
	const visible = models.map((model) => model.key);
	const keys = useListKeys(visible, onToggle);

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
					<tbody
						ref={keys.setBody}
						// biome-ignore lint/a11y/noNoninteractiveTabindex: arrow keys move focus inside this list
						tabIndex={0}
						onKeyDown={keys.onKeyDown}
						onFocus={keys.onFocus}
						onBlur={keys.onBlur}
					>
						{models.map((model) => (
							<ModelRow
								key={model.id}
								model={model}
								checked={selected.has(model.key)}
								focused={keys.focusId === model.key}
								onToggle={onToggle}
								onOpen={onOpen}
								onArm={keys.armFocus}
								onFocusRow={keys.focusRow}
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
	focused,
	onToggle,
	onOpen,
	onArm,
	onFocusRow,
}: {
	model: ModelLine;
	checked: boolean;
	focused: boolean;
	onToggle: (modelKey: string) => void;
	onOpen: (modelId: string) => void;
	onArm: (id: string) => void;
	onFocusRow: (id: string) => void;
}) => {
	const { t } = useTranslation();
	const rowClass = rowClassName(checked, focused);
	const iconClass = checked
		? `${classes.iconButton} ${classes.selectedIcon}`
		: classes.iconButton;

	const handleRowClick = (event: MouseEvent<HTMLTableRowElement>): void => {
		const target = event.target;
		if (!(target instanceof Element)) {
			return;
		}
		if (target.closest("button, a")) {
			return;
		}
		if (target.closest("input")) {
			onFocusRow(model.key);
			return;
		}
		onToggle(model.key);
		onFocusRow(model.key);
	};

	const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onOpen(model.id);
	};

	return (
		<tr
			className={rowClass}
			data-row-id={model.key}
			aria-selected={checked || undefined}
			onMouseDown={(event) => {
				armRow(event, model.key, onArm);
			}}
			onClick={handleRowClick}
		>
			<td className={classes.checkCell}>
				<input
					className={check.input}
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

const rowClassName = (checked: boolean, focused: boolean): string => {
	const names = [classes.row, classes.clickable];
	if (checked) {
		names.push(classes.selected);
	}
	if (focused) {
		names.push(classes.focused);
	}
	return names.join(" ");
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
