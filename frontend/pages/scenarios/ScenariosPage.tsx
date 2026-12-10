import { Search } from "lucide-react";
import { type ChangeEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { ScenarioListItem } from "shared/types";
import { useScenarioList } from "../../hooks/useScenarioList.ts";
import { ScenarioTable } from "./ScenarioTable.tsx";
import classes from "./scenarios.module.css";

export const ScenariosPage = () => {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [query, setQuery] = useState("");
	const { payload, error, loading } = useScenarioList("active");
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

	const handleOpen = (scenario: ScenarioListItem): void => {
		navigate(`/scenarios/${encodeURIComponent(scenario.scenario)}`);
	};

	const emptyLabel = query.trim()
		? t("pages.scenarios.noMatch")
		: t("pages.scenarios.empty");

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
			{loading && !ready ? (
				<p className={classes.status}>{t("pages.scenarios.loading")}</p>
			) : null}
			{error ? (
				<p className={classes.error}>
					{error || t("pages.scenarios.unavailable")}
				</p>
			) : null}
			{ready && scenarios.length === 0 ? (
				<p className={classes.status}>{emptyLabel}</p>
			) : null}
			{ready && scenarios.length > 0 ? (
				<ScenarioTable scenarios={scenarios} onOpen={handleOpen} />
			) : null}
		</div>
	);
};
