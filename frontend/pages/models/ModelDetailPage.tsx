import type { TFunction } from "i18next";
import { KeyRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import type { ModelView } from "shared/types";
import { loadModel } from "../../code/modelsApi.ts";
import { usePageChrome } from "../../code/pageChrome.tsx";
import { formatParamsLong, formatSize } from "./formatModel.ts";
import classes from "./models.module.css";

export const ModelDetailPage = () => {
	const { id } = useParams();
	const { t } = useTranslation();
	const { setCrumbLabel } = usePageChrome();
	const [model, setModel] = useState<ModelView | null | undefined>(undefined);
	const [error, setError] = useState<string | null>(null);
	const [showKeys, setShowKeys] = useState(false);

	useEffect(() => {
		let active = true;
		setModel(undefined);
		setError(null);
		if (!id) {
			setModel(null);
			return;
		}
		loadModel(id)
			.then((next) => {
				if (active) {
					setModel(next);
				}
			})
			.catch((reason: unknown) => {
				if (!active) {
					return;
				}
				const message = reason instanceof Error ? reason.message : "";
				setError(message);
				setModel(null);
			});
		return () => {
			active = false;
		};
	}, [id]);

	useEffect(() => {
		if (!model) {
			setCrumbLabel(null);
			return;
		}
		setCrumbLabel(model.displayName || model.key);
		return () => {
			setCrumbLabel(null);
		};
	}, [model, setCrumbLabel]);

	const handleShowKeys = (): void => {
		setShowKeys((current) => !current);
	};

	if (model === undefined) {
		return (
			<div className={classes.page}>
				<p className={classes.status}>{t("pages.models.loading")}</p>
			</div>
		);
	}

	if (!model) {
		const notice =
			error === null
				? t("pages.models.missing")
				: error || t("pages.models.unavailable");
		return (
			<div className={classes.page}>
				<p className={classes.status}>{notice}</p>
			</div>
		);
	}

	const name = model.displayName || model.key;
	const keysClass = showKeys
		? `${classes.keys} ${classes.keysOn}`
		: classes.keys;
	const speed =
		model.overview.avgTps === null
			? ""
			: t("pages.models.speed", {
					speed: model.overview.avgTps.toFixed(1),
				});

	return (
		<div className={classes.page}>
			<header className={classes.detailHeader}>
				<div>
					<h1 className={classes.title}>{name}</h1>
					<p className={classes.description}>{modelSubtitle(model, t)}</p>
				</div>
				<button
					type="button"
					className={keysClass}
					aria-pressed={showKeys}
					onClick={handleShowKeys}
				>
					<KeyRound size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.models.showKeys")}
				</button>
			</header>
			<section className={classes.section}>
				<h2 className={classes.sectionTitle}>{t("pages.models.specs")}</h2>
				<dl className={classes.specs}>
					<Spec
						label={t("pages.models.architecture")}
						value={model.architecture ?? ""}
					/>
					<Spec
						label={t("pages.models.params")}
						value={formatParamsLong(model.params, model.paramEstimate)}
						numeric
					/>
					<Spec
						label={t("pages.models.quantization")}
						value={model.quant ?? ""}
					/>
					<Spec
						label={t("pages.models.publisher")}
						value={model.publisher ?? ""}
					/>
					<Spec
						label={t("pages.models.sizeOnDisk")}
						value={formatSize(model.sizeGb)}
						numeric
					/>
					<Spec
						label={t("pages.models.active")}
						value={
							model.active
								? t("pages.models.activeYesLms")
								: t("pages.models.activeNo")
						}
					/>
				</dl>
				{showKeys ? (
					<dl className={classes.keyGrid}>
						<Spec label={t("pages.models.modelKey")} value={model.key} mono />
						<Spec label={t("pages.models.documentId")} value={model.id} mono />
					</dl>
				) : null}
			</section>
			<section className={classes.overview}>
				<h2 className={classes.sectionTitle}>{t("pages.models.overview")}</h2>
				<dl className={classes.overviewColumns}>
					<div>
						<dt className={classes.overviewLabel}>
							{t("pages.models.testResults")}
						</dt>
						<dd className={classes.overviewValue}>
							{countLabel(
								model.overview.resultCount,
								t("pages.models.runsOne", {
									count: model.overview.resultCount,
								}),
								t("pages.models.runs", { count: model.overview.resultCount }),
							)}
						</dd>
					</div>
					<div>
						<dt className={classes.overviewLabel}>
							{t("pages.models.evaluations")}
						</dt>
						<dd className={classes.overviewValue}>
							{countLabel(
								model.overview.evaluationCount,
								t("pages.models.completedOne", {
									count: model.overview.evaluationCount,
								}),
								t("pages.models.completed", {
									count: model.overview.evaluationCount,
								}),
							)}
						</dd>
					</div>
					<div>
						<dt className={classes.overviewLabel}>
							{t("pages.models.avgSpeed")}
						</dt>
						<dd className={classes.overviewValue}>{speed}</dd>
					</div>
				</dl>
				<p className={classes.note}>{t("pages.models.detailNote")}</p>
			</section>
		</div>
	);
};

const modelSubtitle = (model: ModelView, translate: TFunction): string => {
	const parts: string[] = [];
	if (model.architecture) {
		parts.push(model.architecture);
	}
	parts.push(
		model.active
			? translate("pages.models.activeState")
			: translate("pages.models.inactiveState"),
	);
	const params = formatParamsLong(model.params, model.paramEstimate);
	if (params) {
		parts.push(translate("pages.models.subtitleParams", { params }));
	}
	return parts.join(" · ");
};

const countLabel = (count: number, one: string, many: string): string => {
	if (count === 1) {
		return one;
	}
	return many;
};

const Spec = ({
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
		<div className={classes.specItem}>
			<dt>{label}</dt>
			<dd className={valueClass}>{value}</dd>
		</div>
	);
};
