import type { TFunction } from "i18next";
import { KeyRound } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import type { ModelView } from "shared/types";
import { loadModel } from "../../code/modelsApi.ts";
import { usePageChrome } from "../../code/pageChrome.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { formatParamsTable, formatSize } from "./formatModel.ts";
import classes from "./models.module.css";

export const ModelDetailPage = () => {
	const { id } = useParams();
	const { t } = useTranslation();
	const { setCrumbLabel } = usePageChrome();
	const dataReady = useDataReady();
	const [model, setModel] = useState<ModelView | null | undefined>(undefined);
	const [error, setError] = useState<string | null>(null);
	const [showKeys, setShowKeys] = useState(false);

	const reloadModel = useCallback((): void => {
		setModel(undefined);
		setError(null);
		if (!id) {
			setModel(null);
			return;
		}
		loadModel(id)
			.then((next) => {
				setModel(next);
			})
			.catch((reason: unknown) => {
				const message = reason instanceof Error ? reason.message : "";
				setError(message);
				setModel(null);
			});
	}, [id]);

	useEffect(() => {
		reloadModel();
	}, [reloadModel]);
	useReloadWhenReady(dataReady, reloadModel);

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
						label={t("pages.models.publisher")}
						value={model.publisher ?? ""}
					/>
					<Spec
						label={t("pages.models.params")}
						value={formatParamsTable(model.params)}
						numeric
					/>
					<Spec
						label={t("pages.models.sizeOnDisk")}
						value={formatSize(model.sizeGb)}
						numeric
					/>
					<Spec
						label={t("pages.models.quantization")}
						value={model.quant ?? ""}
					/>
					<Spec
						label={t("pages.models.active")}
						value={
							model.active
								? t("pages.models.activeYes")
								: t("pages.models.activeNo")
						}
					/>
					{showKeys ? (
						<Spec label={t("pages.models.modelKey")} value={model.key} mono />
					) : null}
					{showKeys ? (
						<Spec label={t("pages.models.documentId")} value={model.id} mono />
					) : null}
				</dl>
			</section>
			<section className={classes.overview}>
				<h2 className={classes.sectionTitle}>{t("pages.models.overview")}</h2>
				<dl className={classes.overviewColumns}>
					<div>
						<dt className={classes.overviewLabel}>
							{t("pages.models.results")}
						</dt>
						<dd className={classes.overviewValue}>
							{model.overview.resultCount}
						</dd>
					</div>
					<div>
						<dt className={classes.overviewLabel}>
							{t("pages.models.evaluations")}
						</dt>
						<dd className={classes.overviewValue}>
							{model.overview.evaluationCount}
						</dd>
					</div>
					<div>
						<dt className={classes.overviewLabel}>
							{t("pages.models.averageTps")}
						</dt>
						<dd className={classes.overviewValue}>{speed}</dd>
					</div>
				</dl>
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
	const params = formatParamsTable(model.params);
	if (params) {
		parts.push(translate("pages.models.subtitleParams", { params }));
	}
	return parts.join(" · ");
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
