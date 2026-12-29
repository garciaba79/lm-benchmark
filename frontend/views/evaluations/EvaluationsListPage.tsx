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
import type { EvaluationList, EvaluationListItem, PinRef } from "shared/types";
import { pinRefKey } from "shared/types";
import { loadEvaluationList } from "../../code/evaluationApi.ts";
import {
	choiceValue,
	evaluationChoiceLabel,
	evaluationPath,
	parseChoiceValue,
} from "../../code/evaluationChoices.ts";
import { itemCount } from "../../code/itemCount.ts";
import { loadPins } from "../../code/pinsApi.ts";
import { readIdList, toggleRow, writeIdList } from "../../code/rowSelection.ts";
import { PinBar } from "../../components/PinBar.tsx";
import { useDataReady } from "../../hooks/useDataReady.ts";
import { usePins } from "../../hooks/usePins.ts";
import { useReloadWhenReady } from "../../hooks/useReloadWhenReady.ts";
import { useRunningJob } from "../../hooks/useRunningJob.ts";
import { useSettingsStatus } from "../../hooks/useSettingsStatus.ts";
import { EvaluationTable } from "./EvaluationTable.tsx";
import classes from "./evaluationList.module.css";
import {
	type EvaluationSortKey,
	evaluationRowId,
	filterEvaluationRows,
	preferredEvaluationPair,
	readEvaluationListSort,
	sameEvaluation,
	sortEvaluationPairs,
	sortEvaluationRows,
	writeEvaluationListSort,
} from "./evaluationList.ts";
import { writeEvaluationScroll } from "./evaluationsState.ts";

const selectedKey = "lm-benchmark.evaluations.listSelected";

const readSelected = (): string[] => {
	try {
		return readIdList(sessionStorage.getItem(selectedKey));
	} catch {
		return [];
	}
};

export const EvaluationsListPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const running = useRunningJob();
	const dataReady = useDataReady(false);
	const { status, error: settingsError } = useSettingsStatus();
	const [list, setList] = useState<EvaluationList | null>(null);
	const [listError, setListError] = useState(false);
	const [choice, setChoice] = useState<string | null>(null);
	const [choiceTouched, setChoiceTouched] = useState(false);
	const [query, setQuery] = useState("");
	const [categories, setCategories] = useState<string[]>([]);
	const [sortKey, setSortKey] = useState<EvaluationSortKey>(
		() => readEvaluationListSort().key,
	);
	const [sortDirection, setSortDirection] = useState(
		() => readEvaluationListSort().direction,
	);
	const [selectedIds, setSelectedIds] = useState<string[]>(readSelected);
	const writesEnabled = !running && dataReady === true;

	const reloadList = useCallback((): void => {
		setListError(false);
		void loadEvaluationList()
			.then((next) => {
				setList(next);
			})
			.catch(() => {
				setList(null);
				setListError(true);
			});
	}, []);

	useEffect(() => {
		reloadList();
	}, [reloadList]);
	useReloadWhenReady(dataReady, reloadList);

	useEffect(() => {
		if (!list || choiceTouched) {
			return;
		}
		if (list.pairs.length === 0) {
			setChoice("");
			return;
		}
		if (!status && !settingsError) {
			return;
		}
		const pairs = sortEvaluationPairs(list.pairs);
		const provider = status?.evaluation.providerId ?? "";
		const model = status?.evaluation.model.trim() ?? "";
		const pair = preferredEvaluationPair(pairs, provider, model);
		setChoice(pair ? choiceValue(pair.provider, pair.model) : "");
	}, [list, status, settingsError, choiceTouched]);

	useEffect(() => {
		if (!list || choice === null || !choice) {
			return;
		}
		const parsed = parseChoiceValue(choice);
		const still = parsed
			? list.pairs.some(
					(pair) =>
						pair.provider === parsed.provider && pair.model === parsed.model,
				)
			: false;
		if (still) {
			return;
		}
		const pairs = sortEvaluationPairs(list.pairs);
		const next = pairs[0];
		setChoice(next ? choiceValue(next.provider, next.model) : "");
	}, [list, choice]);

	useEffect(() => {
		writeEvaluationListSort(sortKey, sortDirection);
	}, [sortKey, sortDirection]);

	const pairs = useMemo(() => {
		return sortEvaluationPairs(list?.pairs ?? []);
	}, [list]);

	const selectedPair = useMemo(() => {
		if (!choice) {
			return null;
		}
		return parseChoiceValue(choice);
	}, [choice]);

	const modelRows = useMemo(() => {
		if (!list || !selectedPair) {
			return [];
		}
		return list.rows.filter(
			(row) =>
				row.provider === selectedPair.provider &&
				row.model === selectedPair.model,
		);
	}, [list, selectedPair]);

	const categoryOptions = useMemo(() => {
		const names = new Set<string>();
		for (const row of modelRows) {
			if (row.category) {
				names.add(row.category);
			}
		}
		return [...names].sort((left, right) =>
			left.localeCompare(right, undefined, { sensitivity: "base" }),
		);
	}, [modelRows]);

	const activeCategories = useMemo(() => {
		return categories.filter((category) => categoryOptions.includes(category));
	}, [categories, categoryOptions]);

	const visible = useMemo(() => {
		const matched = filterEvaluationRows(modelRows, query, activeCategories);
		return sortEvaluationRows(matched, sortKey, sortDirection);
	}, [modelRows, query, activeCategories, sortKey, sortDirection]);

	const choiceReady = list !== null && choice !== null && !listError;

	const exists = useCallback(
		(ref: PinRef): boolean | "unknown" => {
			if (!list) {
				return "unknown";
			}
			return list.rows.some((row) => sameEvaluation(row, ref));
		},
		[list],
	);

	const label = useCallback(
		(ref: PinRef): string => {
			const match = list?.rows.find((row) => sameEvaluation(row, ref));
			const name = match?.name || ref.scenario || "";
			return `${name} · ${ref.model ?? ""}`;
		},
		[list],
	);

	const open = useCallback(
		(ref: PinRef): void => {
			const match = list?.rows.find((row) => sameEvaluation(row, ref));
			if (!match) {
				return;
			}
			const path = evaluationPath(match.id, match.provider, match.model);
			void loadPins("evaluation")
				.then((documents) => {
					const key = pinRefKey("evaluation", ref);
					const found = documents.find((item) => item.refKey === key);
					if (found && typeof found.scroll === "number" && found.scroll >= 0) {
						writeEvaluationScroll(found.scroll);
					}
				})
				.catch(() => {
					// The detail still opens. Its last scroll stays.
				})
				.finally(() => {
					navigate(path);
				});
		},
		[list, navigate],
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
		kind: "evaluation",
		current,
		label,
		open,
		exists,
	});

	const visiblePins = useMemo(() => {
		const keys = new Set(
			visible.map((row) =>
				pinRefKey("evaluation", {
					scenario: row.scenario,
					provider: row.provider,
					model: row.model,
				}),
			),
		);
		return pins.filter((item) => keys.has(item.refKey));
	}, [pins, visible]);

	const pinnedKeys = useMemo(() => {
		const keys = new Set<string>();
		for (const item of pins) {
			keys.add(item.refKey);
		}
		return keys;
	}, [pins]);

	const handleQueryChange = (event: ChangeEvent<HTMLInputElement>): void => {
		setQuery(event.target.value);
	};

	const handleModel = (value: string): void => {
		setChoiceTouched(true);
		setChoice(value);
	};

	const handleSort = (key: EvaluationSortKey): void => {
		if (key === sortKey) {
			setSortDirection((currentDirection) =>
				currentDirection === "asc" ? "desc" : "asc",
			);
			return;
		}
		setSortKey(key);
		setSortDirection("asc");
	};

	const handleSelect = (row: EvaluationListItem, additive: boolean): void => {
		const next = toggleRow(selectedIds, evaluationRowId(row), additive);
		setSelectedIds(next);
		writeIdList(selectedKey, next);
	};

	const handleOpen = (row: EvaluationListItem): void => {
		const id = evaluationRowId(row);
		const next = selectedIds.includes(id) ? selectedIds : [...selectedIds, id];
		setSelectedIds(next);
		writeIdList(selectedKey, next);
		navigate(evaluationPath(row.id, row.provider, row.model));
	};

	const handleTogglePin = (row: EvaluationListItem): void => {
		if (!writesEnabled) {
			return;
		}
		const ref: PinRef = {
			scenario: row.scenario,
			provider: row.provider,
			model: row.model,
		};
		if (pinnedKeys.has(pinRefKey("evaluation", ref))) {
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

	const pinKey = useCallback((row: EvaluationListItem): string => {
		return pinRefKey("evaluation", {
			scenario: row.scenario,
			provider: row.provider,
			model: row.model,
		});
	}, []);

	const emptyLabel =
		modelRows.length === 0
			? t("pages.evaluations.noEvaluations")
			: t("pages.evaluations.listNoMatch");

	return (
		<div className={`${classes.page} ${classes.fill}`}>
			<h1 className={classes.title}>{t("pages.evaluations.title")}</h1>
			<p className={classes.description}>
				{t("pages.evaluations.listDescription")}
			</p>
			{choiceReady ? (
				<p className={classes.count}>
					{itemCount(
						modelRows.length,
						"pages.evaluations.listCountOne",
						"pages.evaluations.listCount",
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
					<span className={classes.srOnly}>
						{t("pages.evaluations.listSearch")}
					</span>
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
						placeholder={t("pages.evaluations.listSearchPlaceholder")}
						onChange={handleQueryChange}
					/>
				</label>
				<MultiSelect
					classNames={{
						root: classes.categoryFilter,
						input: classes.categoryFilterInput,
						pill: classes.categoryPill,
					}}
					data={categoryOptions}
					value={activeCategories}
					onChange={setCategories}
					placeholder={t("pages.evaluations.listCategories")}
					aria-label={t("pages.evaluations.listCategories")}
					searchable
					clearable
					nothingFoundMessage={t("pages.evaluations.listNoCategories")}
					size="xs"
				/>
				{pairs.length > 0 && choice !== null ? (
					<select
						className={classes.modelSelect}
						aria-label={t("pages.evaluations.evaluationModel")}
						value={choice}
						onChange={(event) => {
							handleModel(event.target.value);
						}}
					>
						{pairs.map((pair) => (
							<option
								key={choiceValue(pair.provider, pair.model)}
								value={choiceValue(pair.provider, pair.model)}
							>
								{evaluationChoiceLabel(pair.provider, pair.model)}
							</option>
						))}
					</select>
				) : null}
			</div>
			{listError ? (
				<p className={classes.status}>
					{t("pages.evaluations.listUnavailable")}
				</p>
			) : null}
			{!listError && choiceReady && visible.length === 0 ? (
				<p className={classes.status}>{emptyLabel}</p>
			) : null}
			{!listError && visible.length > 0 ? (
				<EvaluationTable
					rows={visible}
					pinnedKeys={pinnedKeys}
					writesEnabled={writesEnabled}
					sortKey={sortKey}
					sortDirection={sortDirection}
					selectedIds={new Set(selectedIds)}
					onSort={handleSort}
					onSelect={handleSelect}
					onOpen={handleOpen}
					onTogglePin={handleTogglePin}
					rowId={evaluationRowId}
					pinKey={pinKey}
				/>
			) : null}
		</div>
	);
};
