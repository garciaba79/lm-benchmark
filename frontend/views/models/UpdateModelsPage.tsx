import type { TFunction } from "i18next";
import { FlaskConical, KeyRound, RefreshCw, Search } from "lucide-react";
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { reportConsoleError } from "../../code/consoleReport.ts";
import {
	type CurrentJob,
	loadCurrentJob,
	startModelsJob,
	waitUntilJobEnds,
} from "../../code/modelsApi.ts";
import { readIdList, toggleRow, writeIdList } from "../../code/rowSelection.ts";
import { useModelList } from "../../hooks/useModelList.ts";
import { useServicesReady } from "../../hooks/useServicesReady.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { modelSearchText, refreshAge } from "./formatModel.ts";
import { ModelTable } from "./ModelTable.tsx";
import classes from "./models.module.css";

type PendingJob = "refresh" | "dry";

const selectedModelKey = "lm-benchmark.updateModels.selectedIds";

const readUpdateSelection = (): string[] => {
	try {
		return readIdList(sessionStorage.getItem(selectedModelKey));
	} catch {
		return [];
	}
};

export const UpdateModelsPage = () => {
	const { t } = useTranslation();
	const { payload, error, loading, reload } = useModelList("active");
	const servicesReady = useServicesReady() === true;
	const { status } = useSettingsStatus();
	const showDryRun = status?.benchmark.showDryRun === true;
	const [query, setQuery] = useState("");
	const [selectedIds, setSelectedIds] = useState<string[]>(readUpdateSelection);
	const [showKeys, setShowKeys] = useState(false);
	const [currentJob, setCurrentJob] = useState<CurrentJob | null>(null);
	const [pending, setPending] = useState<PendingJob | null>(null);
	const [now, setNow] = useState(() => Date.now());
	const mounted = useRef(true);
	const pendingKind = useRef<PendingJob | null>(null);

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);

	useEffect(() => {
		let active = true;
		const readJob = (): void => {
			loadCurrentJob()
				.then((job) => {
					if (active) {
						setCurrentJob(job);
					}
				})
				.catch(() => {
					if (active) {
						setCurrentJob(null);
					}
				});
		};
		readJob();
		const timer = window.setInterval(readJob, 1000);
		return () => {
			active = false;
			window.clearInterval(timer);
		};
	}, []);

	useEffect(() => {
		const timer = window.setInterval(() => {
			setNow(Date.now());
		}, 30000);
		return () => {
			window.clearInterval(timer);
		};
	}, []);

	const models = useMemo(() => {
		const stored = payload?.models ?? [];
		const needle = query.trim().toLowerCase();
		if (!needle) {
			return stored;
		}
		return stored.filter((model) => {
			return modelSearchText(model, showKeys).includes(needle);
		});
	}, [payload, query, showKeys]);

	const handleQueryChange = (event: ChangeEvent<HTMLInputElement>): void => {
		setQuery(event.target.value);
	};

	const handleShowKeys = (): void => {
		setShowKeys((current) => !current);
	};

	const handleSelect = (model: { id: string }, additive: boolean): void => {
		const next = toggleRow(selectedIds, model.id, additive);
		setSelectedIds(next);
		writeIdList(selectedModelKey, next);
	};

	const handleStart = (dryRun: boolean): void => {
		if (currentJob || pendingKind.current) {
			return;
		}
		const kind: PendingJob = dryRun ? "dry" : "refresh";
		pendingKind.current = kind;
		setPending(kind);
		void runJob(dryRun);
	};

	const runJob = async (dryRun: boolean): Promise<void> => {
		try {
			const started = await startModelsJob(dryRun);
			await waitUntilJobEnds(started.id, () => mounted.current);
			if (!mounted.current) {
				return;
			}
			await reload();
			setNow(Date.now());
		} catch (reason) {
			if (!mounted.current) {
				return;
			}
			const message = reason instanceof Error ? reason.message : "";
			const text = message || t("pages.updateModels.failed");
			reportConsoleError(new Error(text));
		} finally {
			pendingKind.current = null;
			if (mounted.current) {
				setPending(null);
			}
		}
	};

	const busy =
		currentJob !== null || pending !== null || !servicesReady || error !== null;
	const keysClass = showKeys
		? `${classes.keys} ${classes.keysOn}`
		: classes.keys;
	const emptyLabel = query.trim()
		? t("pages.models.noMatch")
		: t("pages.models.empty");
	const storedCount = payload?.models.length ?? 0;
	const refreshed = payload
		? refreshLabel(storedCount, payload.lastModelsRefresh, now, t)
		: "";

	return (
		<div className={`${classes.page} ${classes.wide} ${classes.fill}`}>
			<h1 className={classes.title}>{t("pages.updateModels.title")}</h1>
			{payload ? (
				<>
					<p className={classes.quiet}>{refreshed}</p>
					<p className={classes.quiet}>{modelCount(storedCount, t)}</p>
				</>
			) : null}
			<div className={classes.actions}>
				<button
					type="button"
					className={classes.button}
					disabled={busy}
					aria-busy={pending === "refresh"}
					onClick={() => {
						handleStart(false);
					}}
				>
					<RefreshCw size={14} strokeWidth={1.65} aria-hidden />
					{pending === "refresh"
						? t("pages.updateModels.refreshing")
						: t("pages.updateModels.refresh")}
				</button>
				{showDryRun ? (
					<button
						type="button"
						className={classes.secondary}
						disabled={busy}
						aria-busy={pending === "dry"}
						onClick={() => {
							handleStart(true);
						}}
					>
						<FlaskConical size={14} strokeWidth={1.65} aria-hidden />
						{pending === "dry"
							? t("pages.updateModels.dryRunning")
							: t("pages.updateModels.dryRun")}
					</button>
				) : null}
			</div>
			<div className={classes.toolbar}>
				<label className={classes.search}>
					<span className={classes.srOnly}>{t("pages.models.search")}</span>
					<Search
						className={classes.searchIcon}
						size={14}
						strokeWidth={1.65}
						aria-hidden
					/>
					<input
						className={classes.searchInput}
						type="search"
						value={query}
						placeholder={t("pages.models.searchPlaceholder")}
						onChange={handleQueryChange}
					/>
				</label>
				<button
					type="button"
					className={keysClass}
					aria-pressed={showKeys}
					onClick={handleShowKeys}
				>
					<KeyRound size={14} strokeWidth={1.65} aria-hidden />
					{t("pages.models.showKeys")}
				</button>
			</div>
			{loading && !payload ? (
				<p className={classes.status}>{t("pages.models.loading")}</p>
			) : null}
			{error !== null ? (
				<p className={classes.status}>{t("pages.models.unavailable")}</p>
			) : null}
			{payload && models.length === 0 ? (
				<p className={classes.status}>{emptyLabel}</p>
			) : null}
			{payload && models.length > 0 ? (
				<ModelTable
					models={models}
					showKeys={showKeys}
					showActive={false}
					selectedIds={new Set(selectedIds)}
					onSelect={handleSelect}
					onOpen={null}
				/>
			) : null}
		</div>
	);
};

const modelCount = (count: number, translate: TFunction): string => {
	if (count === 1) {
		return translate("pages.updateModels.modelCountOne");
	}
	return translate("pages.updateModels.modelCount", { count });
};

const refreshLabel = (
	count: number,
	iso: string | null,
	now: number,
	translate: TFunction,
): string => {
	if (count === 0) {
		return translate("pages.updateModels.notUpdated");
	}
	const age = refreshAge(iso, now);
	if (age.kind === "never") {
		return translate("pages.updateModels.refreshUnknown");
	}
	if (age.kind === "justNow") {
		return translate("pages.updateModels.refreshedJustNow");
	}
	const keys = {
		minute: "pages.updateModels.refreshedMinute",
		minutes: "pages.updateModels.refreshedMinutes",
		hour: "pages.updateModels.refreshedHour",
		hours: "pages.updateModels.refreshedHours",
		day: "pages.updateModels.refreshedDay",
		days: "pages.updateModels.refreshedDays",
	} as const;
	return translate(keys[age.kind], { count: age.count });
};
