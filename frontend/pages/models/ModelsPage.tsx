import { KeyRound, Search } from "lucide-react";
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
import { loadModelList } from "../../code/modelsApi.ts";
import { PinBar } from "../../components/PinBar.tsx";
import { useModelList } from "../../hooks/useModelList.ts";
import { usePins } from "../../hooks/usePins.ts";
import {
	isModelSortColumn,
	type ModelSortColumn,
	modelSearchText,
} from "./formatModel.ts";
import { ModelDetailPanel } from "./ModelDetailPanel.tsx";
import { ModelTable } from "./ModelTable.tsx";
import classes from "./models.module.css";

const filterLabelKeys: Record<ModelFilter, string> = {
	active: "pages.models.filters.active",
	inactive: "pages.models.filters.inactive",
	all: "pages.models.filters.all",
};

const selectedModelKey = "lm-benchmark.models.selectedId";
const modelSortKey = "lm-benchmark.models.sort";

interface ModelSortState {
	column: ModelSortColumn;
	ascending: boolean;
}

const readSelectedModel = (): string | null => {
	try {
		return sessionStorage.getItem(selectedModelKey);
	} catch {
		return null;
	}
};

const writeSelectedModel = (id: string | null): void => {
	try {
		if (id) {
			sessionStorage.setItem(selectedModelKey, id);
			return;
		}
		sessionStorage.removeItem(selectedModelKey);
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
	const [query, setQuery] = useState("");
	const [showKeys, setShowKeys] = useState(false);
	const [selectedId, setSelectedId] = useState<string | null>(
		readSelectedModel,
	);
	const [sort, setSort] = useState<ModelSortState>(readModelSort);
	const { payload, error, loading } = useModelList(filter);
	const ready = payload?.filter === filter ? payload : null;

	const models = useMemo(() => {
		const stored = ready?.models ?? [];
		const needle = query.trim().toLowerCase();
		if (!needle) {
			return stored;
		}
		return stored.filter((model) => {
			return modelSearchText(model, showKeys).includes(needle);
		});
	}, [ready, query, showKeys]);

	const selected = models.find((model) => model.id === selectedId) ?? null;
	const unpinRef = useRef<(ref: PinRef) => void>(() => {});

	const current = useCallback((): PinRef | null => {
		if (!selected) {
			return null;
		}
		return { key: selected.key };
	}, [selected]);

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
		if (!ready || !selectedId) {
			return;
		}
		if (!ready.models.some((model) => model.id === selectedId)) {
			setSelectedId(null);
			writeSelectedModel(null);
		}
	}, [ready, selectedId]);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent): void => {
			if (event.key === "Escape") {
				setSelectedId(null);
				writeSelectedModel(null);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, []);

	const handleFilter = (next: ModelFilter): void => {
		setFilter(next);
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

	const handleSelect = (model: ModelView): void => {
		const next = selectedId === model.id ? null : model.id;
		setSelectedId(next);
		writeSelectedModel(next);
	};

	const handleOpen = (model: ModelView): void => {
		setSelectedId(model.id);
		writeSelectedModel(model.id);
		navigate(`/models/${model.id}`);
	};

	const handleClose = (): void => {
		setSelectedId(null);
		writeSelectedModel(null);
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

	const listClass = selected
		? `${classes.list} ${classes.listWithPanel}`
		: classes.list;
	const keysClass = showKeys
		? `${classes.keys} ${classes.keysOn}`
		: classes.keys;
	const emptyLabel = query.trim()
		? t("pages.models.noMatch")
		: t("pages.models.empty");

	return (
		<div className={classes.workspace}>
			<div className={listClass}>
				<h1 className={classes.title}>{t("pages.models.title")}</h1>
				<p className={classes.description}>{t("pages.models.description")}</p>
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
						selectedId={selected?.id ?? null}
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
			{selected ? (
				<ModelDetailPanel
					model={selected}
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
