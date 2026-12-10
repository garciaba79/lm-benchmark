import { Search } from "lucide-react";
import { type ChangeEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { ScenarioListItem } from "shared/types";
import { markScenarioDeleted } from "../../code/scenariosApi.ts";
import { useScenarioList } from "../../hooks/useScenarioList.ts";
import { ScenarioTable } from "./ScenarioTable.tsx";
import classes from "./scenarios.module.css";

export const ScenariosPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [query, setQuery] = useState("");
	const [pending, setPending] = useState<ScenarioListItem | null>(null);
	const [busyScenario, setBusyScenario] = useState<string | null>(null);
	const [actionError, setActionError] = useState("");
	const { payload, error, loading, reload } = useScenarioList("active");
	const ready = payload?.filter === "active" ? payload : null;

	const scenarios = useMemo(() => {
		const stored = ready?.scenarios ?? [];
		const needle = query.trim().toLowerCase();
		if (!needle) {
			return stored;
		}
		return stored.filter((scenario) => {
			const haystack = `${scenario.name} ${scenario.scenario} ${scenario.description}`;
			return haystack.toLowerCase().includes(needle);
		});
	}, [ready, query]);

	const handleQueryChange = (event: ChangeEvent<HTMLInputElement>): void => {
		setQuery(event.target.value);
	};

	const handleDelete = (scenario: ScenarioListItem): void => {
		setActionError("");
		setPending(scenario);
	};

	const handleCancel = (): void => {
		setPending(null);
	};

	const handleConfirmDelete = (): void => {
		if (!pending) {
			return;
		}
		const scenario = pending.scenario;
		setBusyScenario(scenario);
		setActionError("");
		void markScenarioDeleted(scenario)
			.then(async () => {
				setPending(null);
				await reload();
			})
			.catch((reason: unknown) => {
				setActionError(errorText(reason));
			})
			.finally(() => {
				setBusyScenario(null);
			});
	};

	const handleOpen = (scenario: ScenarioListItem): void => {
		navigate(`/scenarios/${encodeURIComponent(scenario.scenario)}`);
	};

	const emptyLabel = query.trim()
		? t("pages.scenarios.noMatch")
		: t("pages.scenarios.empty");
	const retentionDays = ready?.retentionDays ?? 365;

	return (
		<div className={classes.page}>
			<h1 className={classes.title}>{t("pages.scenarios.title")}</h1>
			<p className={classes.description}>{t("pages.scenarios.description")}</p>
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
			</div>
			{pending ? (
				<div className={classes.confirm}>
					<p className={classes.confirmText}>
						{t("pages.scenarios.confirmDelete", {
							name: pending.name,
							days: retentionDays,
						})}
					</p>
					<button
						type="button"
						className={classes.confirmButton}
						disabled={busyScenario === pending.scenario}
						onClick={handleConfirmDelete}
					>
						{t("pages.scenarios.delete")}
					</button>
					<button
						type="button"
						className={classes.cancelButton}
						disabled={busyScenario === pending.scenario}
						onClick={handleCancel}
					>
						{t("pages.scenarios.cancel")}
					</button>
				</div>
			) : null}
			{loading && !ready ? (
				<p className={classes.status}>{t("pages.scenarios.loading")}</p>
			) : null}
			{error ? (
				<p className={classes.error}>
					{error || t("pages.scenarios.unavailable")}
				</p>
			) : null}
			{actionError ? <p className={classes.error}>{actionError}</p> : null}
			{ready && scenarios.length === 0 ? (
				<p className={classes.status}>{emptyLabel}</p>
			) : null}
			{ready && scenarios.length > 0 ? (
				<ScenarioTable
					scenarios={scenarios}
					busyScenario={busyScenario}
					onDelete={handleDelete}
					onOpen={handleOpen}
				/>
			) : null}
		</div>
	);
};

const errorText = (error: unknown): string => {
	if (error instanceof Error && error.message) {
		return error.message;
	}
	return "";
};
