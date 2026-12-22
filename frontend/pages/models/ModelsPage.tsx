import { MultiSelect, Tooltip } from "@mantine/core";
import { KeyRound, Lock, LockOpen, Search } from "lucide-react";
import {
	type ChangeEvent,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
	type ModelFilter,
	type ModelView,
	modelFilters,
	type PinRef,
} from "shared/types";
import { reportConsoleError } from "../../code/consoleReport.ts";
import { itemCount } from "../../code/itemCount.ts";
import { loadModelList } from "../../code/modelsApi.ts";
import { toggleRow } from "../../code/rowSelection.ts";
import { PinBar } from "../../components/PinBar.tsx";
import { useModelList } from "../../hooks/useModelList.ts";
import { usePins } from "../../hooks/usePins.ts";
import {
	filterModelRows,
	isModelSortColumn,
	type ModelSortColumn,
	modelPublishers,
	type ParamSizeFilter,
	paramSizeFilters,
	publishersInList,
} from "./formatModel.ts";
import { ModelDetailPanel } from "./ModelDetailPanel.tsx";
import { ModelTable } from "./ModelTable.tsx";
import classes from "./models.module.css";

const filterLabelKeys: Record<ModelFilter, string> = {
	active: "pages.models.filters.active",
	inactive: "pages.models.filters.inactive",
	all: "pages.models.filters.all",
};

const paramSizeLabelKeys: Record<ParamSizeFilter, string> = {
	"4B": "pages.models.paramsSizes.4B",
	"8B": "pages.models.paramsSizes.8B",
	"14B": "pages.models.paramsSizes.14B",
	"15B+": "pages.models.paramsSizes.15B+",
};

const noModels: ModelView[] = [];
const selectedModelKey = "lm-benchmark.models.selectedId";
const modelSortKey = "lm-benchmark.models.sort";

interface ModelSortState {
	column: ModelSortColumn;
	ascending: boolean;
}

interface ModelHighlight {
	ids: string[];
	panelId: string | null;
}

const emptyHighlight = (): ModelHighlight => {
	return { ids: [], panelId: null };
};

const readModelHighlight = (): ModelHighlight => {
	try {
		const raw = sessionStorage.getItem(selectedModelKey);
		if (!raw) {
			return emptyHighlight();
		}
		if (!raw.startsWith("{")) {
			return { ids: [raw], panelId: raw };
		}
		const parsed: unknown = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") {
			return emptyHighlight();
		}
		const record = parsed as { ids?: unknown; panelId?: unknown };
		const ids = Array.isArray(record.ids)
			? record.ids.filter(
					(item): item is string => typeof item === "string" && item.length > 0,
				)
			: [];
		const panelId =
			typeof record.panelId === "string" && ids.includes(record.panelId)
				? record.panelId
				: null;
		return { ids, panelId };
	} catch {
		return emptyHighlight();
	}
};

const writeModelHighlight = (highlight: ModelHighlight): void => {
	try {
		if (highlight.ids.length === 0 && !highlight.panelId) {
			sessionStorage.removeItem(selectedModelKey);
			return;
		}
		sessionStorage.setItem(selectedModelKey, JSON.stringify(highlight));
	} catch {
		// The browser refused session storage. The open row still follows this visit.
	}
};

const readModelSort = (): ModelSortState => {
	const fallback = { column: "params" as const, ascending: false };
	try {
		const raw = sessionStorage.getItem(modelSortKey);
		if (!raw) {
			return fallback;
		}
		const parsed = JSON.parse(raw) as {
			column?: unknown;
			ascending?: unknown;
		};
		if (
			!isModelSortColumn(parsed.column) ||
			typeof parsed.ascending !== "boolean"
		) {
			return fallback;
		}
		return { column: parsed.column, ascending: parsed.ascending };
	} catch {
		return fallback;
	}
};

const writeModelSort = (sort: ModelSortState): void => {
	try {
		sessionStorage.setItem(modelSortKey, JSON.stringify(sort));
	} catch {
		// The browser refused session storage. The sort still follows this visit.
	}
};

export const ModelsPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [filter, setFilter] = useState<ModelFilter>("active");
	const [paramSizes, setParamSizes] = useState<ParamSizeFilter[]>([]);
	const [paramLocked, setParamLocked] = useState(true);
	const [publishers, setPublishers] = useState<string[]>([]);
	const [query, setQuery] = useState("");
	const [showKeys, setShowKeys] = useState(false);
	const [highlight, setHighlight] =
		useState<ModelHighlight>(readModelHighlight);
	const [sort, setSort] = useState<ModelSortState>(readModelSort);
	const { payload, error, loading } = useModelList(filter);
	const ready = payload?.filter === filter ? payload : null;

	const stored = ready?.models ?? noModels;
	const publisherOptions = useMemo(() => {
		return modelPublishers(stored);
	}, [stored]);
	const selectedPublishers = useMemo(() => {
		if (!ready) {
			return publishers;
		}
		return publishersInList(publishers, publisherOptions);
	}, [ready, publishers, publisherOptions]);

	const models = useMemo(() => {
		return filterModelRows(
			stored,
			query,
			showKeys,
			paramSizes,
			selectedPublishers,
		);
	}, [stored, query, showKeys, paramSizes, selectedPublishers]);

	const selectedIds = new Set(highlight.ids);
	const panelModel =
		models.find((model) => model.id === highlight.panelId) ?? null;
	const unpinRef = useRef<(ref: PinRef) => void>(() => {});

	const current = useCallback((): PinRef | null => {
		if (!panelModel) {
			return null;
		}
		return { key: panelModel.key };
	}, [panelModel]);

	const label = useCallback(
		(ref: PinRef): string => {
			const key = ref.key ?? "";
			const model = ready?.models.find((item) => item.key === key);
			if (!model) {
				return key;
			}
			return model.displayName || model.key;
		},
		[ready],
	);

	const open = useCallback(
		(ref: PinRef): void => {
			const key = ref.key;
			if (!key) {
				return;
			}
			const known = ready?.models.find((model) => model.key === key);
			if (known) {
				navigate(`/models/${known.id}`);
				return;
			}
			void openStoredModel(key, navigate, () => {
				unpinRef.current(ref);
			});
		},
		[navigate, ready],
	);

	const modelExists = useCallback(
		(ref: PinRef): boolean | "unknown" => {
			if (!ready) {
				return "unknown";
			}
			const key = ref.key ?? "";
			if (!key) {
				return false;
			}
			const found = ready.models.find((model) => model.key === key);
			if (!found) {
				if (filter === "inactive") {
					return "unknown";
				}
				return false;
			}
			if (!found.active) {
				return false;
			}
			return true;
		},
		[ready, filter],
	);

	const {
		pins,
		ready: pinsReady,
		pin,
		unpin,
		openPin,
	} = usePins({
		kind: "model",
		current,
		label,
		open,
		exists: modelExists,
	});
	unpinRef.current = unpin;

	const visiblePins = useMemo(() => {
		const keys = new Set<string>();
		for (const model of models) {
			if (model.active) {
				keys.add(model.key);
			}
		}
		return pins.filter((item) => {
			const key = item.ref.key;
			return typeof key === "string" && keys.has(key);
		});
	}, [pins, models]);

	const pinnedKeys = useMemo(() => {
		const keys = new Set<string>();
		for (const item of pins) {
			if (item.ref.key) {
				keys.add(item.ref.key);
			}
		}
		return keys;
	}, [pins]);

	useEffect(() => {
		if (!ready) {
			return;
		}
		setPublishers((current) => {
			const next = publishersInList(current, publisherOptions);
			if (next.length === current.length) {
				return current;
			}
			return next;
		});
	}, [ready, publisherOptions]);

	useEffect(() => {
		if (!ready) {
			return;
		}
		const known = new Set(ready.models.map((model) => model.id));
		setHighlight((current) => {
			const ids = current.ids.filter((id) => known.has(id));
			const panelId =
				current.panelId && ids.includes(current.panelId)
					? current.panelId
					: null;
			if (ids.length === current.ids.length && panelId === current.panelId) {
				return current;
			}
			const next = { ids, panelId };
			writeModelHighlight(next);
			return next;
		});
	}, [ready]);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent): void => {
			if (event.key !== "Escape") {
				return;
			}
			setHighlight((current) => {
				if (!current.panelId) {
					return current;
				}
				const next = { ids: current.ids, panelId: null };
				writeModelHighlight(next);
				return next;
			});
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, []);

	const handleFilter = (next: ModelFilter): void => {
		setFilter(next);
	};

	const handleParamSize = (size: ParamSizeFilter): void => {
		setParamSizes((current) => {
			if (paramLocked) {
				if (current.length === 1 && current[0] === size) {
					return [];
				}
				return [size];
			}
			if (current.includes(size)) {
				return current.filter((item) => item !== size);
			}
			const next = [...current, size];
			return next;
		});
	};

	const handleParamLock = (): void => {
		const nextLocked = !paramLocked;
		setParamLocked(nextLocked);
		if (!nextLocked || paramSizes.length <= 1) {
			return;
		}
		const kept = paramSizes[paramSizes.length - 1];
		if (!kept) {
			return;
		}
		setParamSizes([kept]);
	};

	const handlePublishers = (next: string[]): void => {
		setPublishers(next);
	};

	const handleSortState = (
		column: ModelSortColumn,
		ascending: boolean,
	): void => {
		const next = { column, ascending };
		setSort(next);
		writeModelSort(next);
	};

	const handleQueryChange = (event: ChangeEvent<HTMLInputElement>): void => {
		setQuery(event.target.value);
	};

	const handleShowKeys = (): void => {
		setShowKeys((current) => !current);
	};

	const handleSelect = (model: ModelView, additive: boolean): void => {
		setHighlight((current) => {
			const ids = toggleRow(current.ids, model.id, additive);
			const kept =
				current.panelId && ids.includes(current.panelId)
					? current.panelId
					: null;
			const panelId = additive ? kept : (ids[0] ?? null);
			const next = { ids, panelId };
			writeModelHighlight(next);
			return next;
		});
	};

	const handleOpen = (model: ModelView): void => {
		setHighlight((current) => {
			const ids = current.ids.includes(model.id)
				? current.ids
				: [...current.ids, model.id];
			const next = { ids, panelId: model.id };
			writeModelHighlight(next);
			return next;
		});
		navigate(`/models/${model.id}`);
	};

	const handleClose = (): void => {
		setHighlight((current) => {
			if (!current.panelId) {
				return current;
			}
			const next = { ids: current.ids, panelId: null };
			writeModelHighlight(next);
			return next;
		});
	};

	const handleTogglePin = (model: ModelView): void => {
		if (!model.active) {
			return;
		}
		const ref: PinRef = { key: model.key };
		if (pinnedKeys.has(model.key)) {
			unpin(ref);
			return;
		}
		pin(ref);
	};

	const handleClearPins = (): void => {
		for (const item of visiblePins) {
			unpin(item.ref);
		}
	};

	const listClass = panelModel
		? `${classes.list} ${classes.listWithPanel}`
		: classes.list;
	const keysClass = showKeys
		? `${classes.keys} ${classes.keysOn}`
		: classes.keys;
	const paramLockLabel = paramLocked
		? t("pages.models.paramsLocked")
		: t("pages.models.paramsUnlocked");
	const narrowed =
		query.trim().length > 0 ||
		paramSizes.length > 0 ||
		selectedPublishers.length > 0;
	const emptyLabel = narrowed
		? t("pages.models.noMatch")
		: t("pages.models.empty");

	return (
		<div className={classes.workspace}>
			<div className={listClass}>
				<h1 className={classes.title}>{t("pages.models.title")}</h1>
				<p className={classes.description}>{t("pages.models.description")}</p>
				{ready ? (
					<p className={classes.count}>
						{itemCount(
							stored.length,
							"pages.counts.modelOne",
							"pages.counts.models",
							t,
						)}
					</p>
				) : null}
				<div className={classes.pins}>
					<PinBar
						pins={visiblePins}
						ready={pinsReady}
						onOpen={openPin}
						onUnpin={unpin}
						onClear={handleClearPins}
					/>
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
					<fieldset
						className={classes.segmented}
						aria-label={t("pages.models.filter")}
					>
						{modelFilters.map((value) => (
							<button
								key={value}
								type="button"
								className={classes.segment}
								aria-pressed={filter === value}
								onClick={() => {
									handleFilter(value);
								}}
							>
								{t(filterLabelKeys[value])}
							</button>
						))}
					</fieldset>
					<fieldset
						className={classes.segmented}
						aria-label={t("pages.models.paramsFilter")}
					>
						{paramSizeFilters.map((size) => {
							const button = (
								<button
									key={size}
									type="button"
									className={classes.segment}
									aria-pressed={paramSizes.includes(size)}
									onClick={() => {
										handleParamSize(size);
									}}
								>
									{t(paramSizeLabelKeys[size])}
								</button>
							);
							if (size !== "15B+") {
								return button;
							}
							return (
								<Tooltip
									key={size}
									label={t("pages.models.params15bHint")}
									events={{ hover: true, focus: true, touch: true }}
								>
									{button}
								</Tooltip>
							);
						})}
						<Tooltip
							label={paramLockLabel}
							events={{ hover: true, focus: true, touch: true }}
						>
							<button
								type="button"
								className={`${classes.segment} ${classes.segmentIcon}`}
								aria-pressed={paramLocked}
								aria-label={paramLockLabel}
								onClick={handleParamLock}
							>
								{paramLocked ? (
									<Lock size={14} strokeWidth={1.65} aria-hidden />
								) : (
									<LockOpen size={14} strokeWidth={1.65} aria-hidden />
								)}
							</button>
						</Tooltip>
					</fieldset>
					<MultiSelect
						classNames={{
							root: classes.publisherFilter,
							input: classes.publisherFilterInput,
							pill: classes.publisherPill,
						}}
						data={publisherOptions}
						value={selectedPublishers}
						onChange={handlePublishers}
						placeholder={t("pages.models.publishers")}
						aria-label={t("pages.models.publishers")}
						searchable
						clearable
						nothingFoundMessage={t("pages.models.noPublishers")}
						size="xs"
					/>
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
				{loading && !ready ? (
					<p className={classes.status}>{t("pages.models.loading")}</p>
				) : null}
				{error !== null ? (
					<p className={classes.status}>{t("pages.models.unavailable")}</p>
				) : null}
				{ready && models.length === 0 ? (
					<p className={classes.status}>{emptyLabel}</p>
				) : null}
				{ready && models.length > 0 ? (
					<ModelTable
						models={models}
						showKeys={showKeys}
						showActive={filter === "all"}
						selectedIds={selectedIds}
						onSelect={handleSelect}
						onOpen={handleOpen}
						pinnedKeys={pinnedKeys}
						onTogglePin={handleTogglePin}
						sortColumn={sort.column}
						ascending={sort.ascending}
						onSortState={handleSortState}
					/>
				) : null}
			</div>
			{panelModel ? (
				<ModelDetailPanel
					model={panelModel}
					showKeys={showKeys}
					onClose={handleClose}
				/>
			) : null}
		</div>
	);
};

const openStoredModel = async (
	key: string,
	navigate: (path: string) => void,
	unpin: () => void,
): Promise<void> => {
	try {
		const all = await loadModelList("all");
		const found = all.models.find((model) => model.key === key);
		if (!found) {
			unpin();
			return;
		}
		navigate(`/models/${found.id}`);
	} catch (error) {
		reportConsoleError(error);
	}
};
