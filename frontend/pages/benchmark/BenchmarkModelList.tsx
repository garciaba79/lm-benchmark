import { ArrowUpRight } from "lucide-react";
import type { MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import type { BenchmarkModelRow } from "shared/types";
import classes from "./benchmark.module.css";

export const BenchmarkModelList = ({
	models,
	selected,
	onToggle,
	onOpen,
}: {
	models: BenchmarkModelRow[];
	selected: ReadonlySet<string>;
	onToggle: (modelKey: string) => void;
	onOpen: (modelId: string) => void;
}) => {
	const { t } = useTranslation();

	return (
		<div className={classes.modelList}>
			{models.map((model) => {
				const checked = selected.has(model.key);
				const rowClass = checked
					? `${classes.modelRow} ${classes.selected}`
					: classes.modelRow;
				const handleOpen = (event: MouseEvent<HTMLButtonElement>): void => {
					event.preventDefault();
					event.stopPropagation();
					onOpen(model.id);
				};

				return (
					<div key={model.id} className={rowClass}>
						<label className={classes.modelLabel}>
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
							<span className={classes.modelName}>{model.displayName}</span>
						</label>
						<button
							type="button"
							className={classes.iconButton}
							title={t("pages.benchmark.openModel", {
								name: model.displayName,
							})}
							aria-label={t("pages.benchmark.openModel", {
								name: model.displayName,
							})}
							onClick={handleOpen}
						>
							<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
						</button>
					</div>
				);
			})}
		</div>
	);
};
