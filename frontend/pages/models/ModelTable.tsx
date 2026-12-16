import { ArrowUpRight, Pin } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { ModelView } from "shared/types";
import { formatParamsTable, formatSize } from "./formatModel.ts";
import classes from "./models.module.css";

interface ModelTableProps {
	models: ModelView[];
	showKeys: boolean;
	showActive: boolean;
	activeShowsYes: boolean;
	selectedId: string | null;
	onSelect: ((model: ModelView) => void) | null;
	onOpen: ((model: ModelView) => void) | null;
	pinnedKeys?: ReadonlySet<string>;
	onTogglePin?: (model: ModelView) => void;
}

export const ModelTable = ({
	models,
	showKeys,
	showActive,
	activeShowsYes,
	selectedId,
	onSelect,
	onOpen,
	pinnedKeys,
	onTogglePin,
}: ModelTableProps) => {
	const { t } = useTranslation();

	return (
		<div className={classes.tableWrap}>
			<table className={classes.table}>
				<thead>
					<tr>
						<th scope="col">{t("pages.models.columns.name")}</th>
						<th scope="col">{t("pages.models.columns.architecture")}</th>
						<th scope="col" aria-sort="descending">
							{t("pages.models.columns.params")}
						</th>
						<th scope="col">{t("pages.models.columns.quant")}</th>
						<th scope="col">{t("pages.models.columns.size")}</th>
						<th scope="col">{t("pages.models.columns.publisher")}</th>
						{showActive ? (
							<th scope="col">{t("pages.models.columns.active")}</th>
						) : null}
						{onTogglePin ? (
							<th scope="col" className={classes.detailCell}>
								<span className={classes.srOnly}>
									{t("pages.models.columns.pin")}
								</span>
							</th>
						) : null}
						{onOpen ? (
							<th scope="col" className={classes.detailCell}>
								<span className={classes.srOnly}>
									{t("pages.models.columns.details")}
								</span>
							</th>
						) : null}
					</tr>
				</thead>
				<tbody>
					{models.map((model) => {
						const selected = model.id === selectedId;
						const name = model.displayName || model.key;
						const rowClass = rowClassName(selected, onSelect !== null);
						const handleClick = (): void => {
							onSelect?.(model);
						};
						const handleDoubleClick = (): void => {
							onOpen?.(model);
						};
						const handleKeyDown = (
							event: KeyboardEvent<HTMLTableRowElement>,
						): void => {
							if (event.key === "Enter" && onSelect) {
								onSelect(model);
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
						const activeCell =
							activeShowsYes && model.active ? t("pages.models.activeYes") : "";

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
									{formatParamsTable(model.params, model.paramEstimate)}
								</td>
								<td>{model.quant ?? ""}</td>
								<td className={classes.numeric}>{formatSize(model.sizeGb)}</td>
								<td>{model.publisher ?? ""}</td>
								{showActive ? <td>{activeCell}</td> : null}
								{onTogglePin ? (
									<td className={classes.detailCell}>
										<button
											type="button"
											className={pinClass}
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
									<td className={classes.detailCell}>
										<button
											type="button"
											className={`${classes.iconButton} ${selected ? classes.selectedIcon : ""}`}
											aria-label={t("pages.models.openDetails", { name })}
											title={t("pages.models.openFull")}
											onClick={handleOpenClick}
										>
											<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
										</button>
									</td>
								) : null}
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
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
