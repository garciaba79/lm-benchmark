import { ArrowUpRight, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { ModelView } from "shared/types";
import { formatParamsLong, formatSize } from "./formatModel.ts";
import classes from "./models.module.css";

interface ModelDetailPanelProps {
	model: ModelView;
	showKeys: boolean;
	onClose: () => void;
}

export const ModelDetailPanel = ({
	model,
	showKeys,
	onClose,
}: ModelDetailPanelProps) => {
	const { t } = useTranslation();
	const name = model.displayName || model.key;
	const params = formatParamsLong(model.params, model.paramEstimate);
	const speed =
		model.overview.avgTps === null
			? ""
			: t("pages.models.speed", {
					speed: model.overview.avgTps.toFixed(1),
				});

	return (
		<aside className={classes.panel} aria-label={t("pages.models.panel")}>
			<div className={classes.panelBody}>
				<div className={classes.panelHeader}>
					<h2 className={classes.panelName}>{name}</h2>
					<button
						type="button"
						className={classes.close}
						aria-label={t("pages.models.closePanel")}
						onClick={onClose}
					>
						<X size={16} strokeWidth={1.65} aria-hidden />
					</button>
				</div>
				<dl className={classes.specStack}>
					<Fact
						label={t("pages.models.architecture")}
						value={model.architecture ?? ""}
					/>
					<Fact label={t("pages.models.params")} value={params} numeric />
					<Fact
						label={t("pages.models.quantization")}
						value={model.quant ?? ""}
					/>
					<Fact
						label={t("pages.models.sizeOnDisk")}
						value={formatSize(model.sizeGb)}
						numeric
					/>
					<Fact
						label={t("pages.models.publisher")}
						value={model.publisher ?? ""}
					/>
					<Fact
						label={t("pages.models.active")}
						value={
							model.active
								? t("pages.models.activeYesLms")
								: t("pages.models.activeNo")
						}
					/>
					{showKeys ? (
						<Fact label={t("pages.models.modelKey")} value={model.key} mono />
					) : null}
					{showKeys ? (
						<Fact label={t("pages.models.documentId")} value={model.id} mono />
					) : null}
				</dl>
				<dl className={classes.overviewStack}>
					<Fact
						label={t("pages.models.testResults")}
						value={countLabel(
							model.overview.resultCount,
							t("pages.models.runsOne", {
								count: model.overview.resultCount,
							}),
							t("pages.models.runs", { count: model.overview.resultCount }),
						)}
						numeric
					/>
					<Fact
						label={t("pages.models.evaluations")}
						value={countLabel(
							model.overview.evaluationCount,
							t("pages.models.completedOne", {
								count: model.overview.evaluationCount,
							}),
							t("pages.models.completed", {
								count: model.overview.evaluationCount,
							}),
						)}
						numeric
					/>
					<Fact label={t("pages.models.avgSpeed")} value={speed} numeric />
				</dl>
				<p className={classes.note}>{t("pages.models.panelNote")}</p>
			</div>
			<div className={classes.panelFooter}>
				<Link className={classes.fullLink} to={`/models/${model.id}`}>
					<span>{t("pages.models.openFull")}</span>
					<ArrowUpRight size={14} strokeWidth={1.65} aria-hidden />
				</Link>
			</div>
		</aside>
	);
};

const countLabel = (count: number, one: string, many: string): string => {
	if (count === 1) {
		return one;
	}
	return many;
};

const Fact = ({
	label,
	value,
	numeric = false,
	mono = false,
}: {
	label: string;
	value: string;
	numeric?: boolean;
	mono?: boolean;
}) => {
	const valueClass = mono
		? classes.mono
		: numeric
			? classes.numeric
			: undefined;
	return (
		<div className={classes.specLine}>
			<dt>{label}</dt>
			<dd className={valueClass}>{value}</dd>
		</div>
	);
};
