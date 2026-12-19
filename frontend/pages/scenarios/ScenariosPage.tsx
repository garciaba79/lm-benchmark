import { MultiSelect } from "@mantine/core";
import { Search } from "lucide-react";
import {
	type ChangeEvent,
	useCallback,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { PinRef, ScenarioListItem } from "shared/types";
import { itemCount } from "../../code/itemCount.ts";
import { reportScenarioFailure } from "../../code/scenarioFailure.ts";
import {
	scenarioAddPath,
	scenarioDetailPath,
} from "../../code/scenarioPaths.ts";
import { restoreScenario } from "../../code/scenariosApi.ts";
import { PinBar } from "../../components/PinBar.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { usePins } from "../../hooks/usePins.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useScenarioList } from "../../hooks/useScenarioList.ts";
import { ScenarioTable } from "./ScenarioTable.tsx";
import {
	filterScenarios,
	readScenarioSort,
	type ScenarioSortKey,
	sortScenarios,
	writeScenarioSort,
} from "./scenarioList.ts";
import classes from "./scenarios.module.css";

const selectedScenarioKey = "lm-benchmark.scenarios.selectedId";

const readSelectedScenario = (): string | null => {
	try {
		return sessionStorage.getItem(selectedScenarioKey);
	} catch {
		return null;
	}
};

const writeSelectedScenario = (id: string | null): void => {
	try {
		if (id) {
			sessionStorage.setItem(selectedScenarioKey, id);
			return;
		}
		sessionStorage.removeItem(selectedScenarioKey);
	} catch {
		// The browser refused session storage. The highlight still follows this visit.
	}
};

export const ScenariosPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const running = useRunningJob();
	const dataReady = useDataReady();
	const [query, setQuery] = useState("");
	const [categories, setCategories] = useState<string[]>([]);
	const [inactive, setInactive] = useState(false);
	const [restored, setRestored] = useState<ReadonlySet<string>>(new Set());
	const [sortKey, setSortKey] = useState<ScenarioSortKey>(
		() => readScenarioSort().key,
	);
	const [sortDirection, setSortDirection] = useState(
		() => readScenarioSort().direction,
	);
	const [selectedId, setSelectedId] = useState<string | null>(
		readSelectedScenario,
	);
	const filter = inactive ? "inactive" : "active";
	const { payload, error, loading } = useScenarioList(filter);
	const ready = payload?.filter === filter ? payload : null;
	const writesEnabled = !running && dataReady === true;

	const stored = useMemo(() => {
		const rows = ready?.scenarios ?? [];
		if (!inactive || restored.size === 0) {
			return rows;
		}
		return rows.map((scenario) => {
			if (!restored.has(scenario.id)) {
				return scenario;
			}
			return { ...scenario, active: true };
		});
	}, [ready, inactive, restored]);

	const categoryOptions = useMemo(() => {
		const names = new Set<string>();
		for (const scenario of stored) {
			if (scenario.category) {
				names.add(scenario.category);
			}
		}
		return [...names].sort((left, right) =>
			left.localeCompare(right, undefined, { sensitivity: "base" }),
		);
	}, [stored]);

	const scenarios = useMemo(() => {
		const matched = filterScenarios(stored, query, categories);
		return sortScenarios(matched, sortKey, sortDirection);
	}, [stored, query, categories, sortKey, sortDirection]);

	const scenarioExists = useCallback(
		(ref: PinRef): boolean | "unknown" => {
			if (!ready) {
				return "unknown";
			}
			const key = ref.scenario ?? "";
			if (!key) {
				return false;
			}
			const found = stored.find((scenario) => scenario.scenario === key);
			if (!found) {
				if (inactive) {
					return "unknown";
				}
				return false;
			}
			if (!found.active) {
				return false;
			}
			return true;
		},
		[ready, stored, inactive],
	);

	const label = useCallback(
		(ref: PinRef): string => {
			const key = ref.scenario ?? "";
			const scenario = stored.find((item) => item.scenario === key);
			if (!scenario) {
				return key;
			}
			return scenario.name || key;
		},
		[stored],
	);

	const open = useCallback(
		(ref: PinRef): void => {
			const key = ref.scenario;
			if (!key) {
				return;
			}
			const known = stored.find((scenario) => scenario.scenario === key);
			const id = known?.id ?? key;
			navigate(scenarioDetailPath("/scenarios", id));
		},
		[navigate, stored],
	);

	const current = useCallback((): PinRef | null => {
		return null;
	}, []);

	const {
		pins,
		ready: pinsReady,
		pin,
		unpin,
		openPin,
	} = usePins({
		kind: "scenario",
		current,
		label,
		open,
		exists: scenarioExists,
	});

	const visiblePins = useMemo(() => {
		const keys = new Set<string>();
		for (const scenario of scenarios) {
			if (scenario.active) {
				keys.add(scenario.scenario);
			}
		}
		return pins.filter((item) => {
			const key = item.ref.scenario;
			return typeof key === "string" && keys.has(key);
		});
	}, [pins, scenarios]);

	const pinnedKeys = useMemo(() => {
		const keys = new Set<string>();
		for (const item of pins) {
			if (item.ref.scenario) {
				keys.add(item.ref.scenario);
			}
		}
		return keys;
	}, [pins]);

	const handleQueryChange = (event: ChangeEvent<HTMLInputElement>): void => {
		setQuery(event.target.value);
	};

	useEffect(() => {
		writeScenarioSort(sortKey, sortDirection);
	}, [sortKey, sortDirection]);

	const handleFilter = (next: boolean): void => {
		if (next === inactive) {
			return;
		}
		setInactive(next);
		setRestored(new Set());
		setSortKey("name");
		setSortDirection("asc");
	};

	const handleSort = (key: ScenarioSortKey): void => {
		if (key === sortKey) {
			setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
			return;
		}
		setSortKey(key);
		setSortDirection("asc");
	};

	const handleSelect = (scenario: ScenarioListItem): void => {
		const next = selectedId === scenario.id ? null : scenario.id;
		setSelectedId(next);
		writeSelectedScenario(next);
	};

	const handleOpen = (scenario: ScenarioListItem): void => {
		setSelectedId(scenario.id);
		writeSelectedScenario(scenario.id);
		navigate(scenarioDetailPath("/scenarios", scenario.id));
	};

	const handleAdd = (): void => {
		navigate(scenarioAddPath());
	};

	const handleTogglePin = (scenario: ScenarioListItem): void => {
		if (!scenario.active) {
			return;
		}
		const ref: PinRef = { scenario: scenario.scenario };
		if (pinnedKeys.has(scenario.scenario)) {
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

	const handleRestore = (scenario: ScenarioListItem): void => {
		if (!writesEnabled || scenario.active) {
			return;
		}
		void restoreScenario(scenario.id)
			.then(() => {
				setRestored((current) => {
					const next = new Set(current);
					next.add(scenario.id);
					return next;
				});
			})
			.catch(() => {
				reportScenarioFailure(t("pages.scenarios.restoreFailed"));
			});
	};

	const narrowed = query.trim().length > 0 || categories.length > 0;
	const emptyLabel = narrowed
		? t("pages.scenarios.noMatch")
		: inactive
			? t("pages.scenarios.emptyInactive")
			: t("pages.scenarios.empty");

	return (
		<div className={classes.page}>
			<h1 className={classes.title}>{t("pages.scenarios.title")}</h1>
			<p className={classes.description}>{t("pages.scenarios.description")}</p>
			{ready ? (
				<p className={classes.count}>
					{itemCount(
						stored.length,
						"pages.counts.scenarioOne",
						"pages.counts.scenarios",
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
					<span className={classes.srOnly}>{t("pages.scenarios.search")}</span>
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
						placeholder={t("pages.scenarios.searchPlaceholder")}
						onChange={handleQueryChange}
					/>
				</label>
				<fieldset
					className={classes.segmented}
					aria-label={t("pages.scenarios.statusFilter")}
				>
					<button
						type="button"
						className={classes.segment}
						aria-pressed={!inactive}
						onClick={() => {
							handleFilter(false);
						}}
					>
						{t("pages.scenarios.active")}
					</button>
					<button
						type="button"
						className={classes.segment}
						aria-pressed={inactive}
						onClick={() => {
							handleFilter(true);
						}}
					>
						{t("pages.scenarios.inactive")}
					</button>
				</fieldset>
				<MultiSelect
					classNames={{
						root: classes.categoryFilter,
						input: classes.categoryFilterInput,
						pill: classes.categoryPill,
					}}
					data={categoryOptions}
					value={categories}
					onChange={setCategories}
					placeholder={t("pages.scenarios.categories")}
					aria-label={t("pages.scenarios.categories")}
					searchable
					clearable
					nothingFoundMessage={t("pages.scenarios.noCategories")}
					size="xs"
				/>
				<button
					type="button"
					className={classes.secondary}
					disabled={!writesEnabled}
					onClick={handleAdd}
				>
					{t("pages.scenarios.add")}
				</button>
			</div>
			{loading && !ready ? (
				<p className={classes.status}>{t("pages.scenarios.loading")}</p>
			) : null}
			{error !== null && !loading ? (
				<p className={classes.status}>{t("pages.scenarios.unavailable")}</p>
			) : null}
			{ready && scenarios.length === 0 ? (
				<p className={classes.status}>{emptyLabel}</p>
			) : null}
			{ready && scenarios.length > 0 ? (
				<ScenarioTable
					scenarios={scenarios}
					inactive={inactive}
					pinnedKeys={pinnedKeys}
					writesEnabled={writesEnabled}
					sortKey={sortKey}
					sortDirection={sortDirection}
					selectedId={selectedId}
					onSort={handleSort}
					onSelect={handleSelect}
					onOpen={handleOpen}
					onTogglePin={handleTogglePin}
					onRestore={handleRestore}
				/>
			) : null}
		</div>
	);
};
