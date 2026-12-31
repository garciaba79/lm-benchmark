import {
	ChartColumn,
	ChevronRight,
	Database,
	FileText,
	List,
	type LucideIcon,
	MessageSquareText,
	Play,
	RefreshCw,
	Settings,
	SlidersHorizontal,
	SquareCheck,
} from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink } from "react-router-dom";
import {
	type NavIcon,
	type NavItem,
	navGroups,
	settingsItem,
} from "../code/shellRoutes.ts";
import { BrandIcon } from "./BrandIcon.tsx";
import classes from "./Sidebar.module.css";

const navIcons: Record<NavIcon, LucideIcon> = {
	list: List,
	fileText: FileText,
	chartColumn: ChartColumn,
	database: Database,
	refreshCw: RefreshCw,
	play: Play,
	sliders: SlidersHorizontal,
	squareCheck: SquareCheck,
	messageSquareText: MessageSquareText,
	settings: Settings,
};

interface NavItemLinkProps {
	item: NavItem;
	collapsed: boolean;
}

const getNavClassName = ({ isActive }: { isActive: boolean }): string => {
	if (isActive) {
		return `${classes.navItem} ${classes.navItemActive}`;
	}
	return classes.navItem;
};

const NavItemLink = ({ item, collapsed }: NavItemLinkProps) => {
	const { t } = useTranslation();
	const Icon = navIcons[item.icon];
	const label = t(item.labelKey);
	const itemTitle = collapsed ? label : undefined;
	const labelClass = collapsed ? classes.hidden : undefined;

	return (
		<NavLink
			to={item.to}
			end={item.match === "exact"}
			title={itemTitle}
			className={getNavClassName}
		>
			<Icon
				className={classes.navIcon}
				size={16}
				strokeWidth={1.65}
				aria-hidden
			/>
			<span className={labelClass}>{label}</span>
		</NavLink>
	);
};

export const Sidebar = () => {
	const { t } = useTranslation();
	const [collapsed, setCollapsed] = useState(false);
	const versionText = `v${import.meta.env.VITE_APP_VERSION}`;

	const handleCollapseClick = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		setCollapsed(true);
	};

	const handleBrandClick = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		setCollapsed(false);
	};

	const expandFromRail = (target: EventTarget | null): boolean => {
		if (!collapsed) {
			return false;
		}
		if (!(target instanceof Element)) {
			return false;
		}
		const interactive = target.closest("a, button");
		if (interactive) {
			return false;
		}
		setCollapsed(false);
		return true;
	};

	const handleSidebarClick = (event: MouseEvent<HTMLElement>): void => {
		expandFromRail(event.target);
	};

	const handleSidebarKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
		if (event.key !== "Enter" && event.key !== " ") {
			return;
		}
		const expanded = expandFromRail(event.target);
		if (!expanded) {
			return;
		}
		event.preventDefault();
	};

	let sidebarClass = classes.sidebar;
	if (collapsed) {
		sidebarClass = `${classes.sidebar} ${classes.sidebarCollapsed}`;
	}

	const brandIcon = <BrandIcon className={classes.brandIcon} />;

	return (
		<aside
			className={sidebarClass}
			onClick={handleSidebarClick}
			onKeyDown={handleSidebarKeyDown}
		>
			<div>
				<div className={classes.brand}>
					<div className={classes.brandIdentity}>
						{collapsed ? (
							<button
								type="button"
								className={classes.brandButton}
								aria-label={t("nav.expand")}
								onClick={handleBrandClick}
							>
								{brandIcon}
							</button>
						) : (
							brandIcon
						)}
						<div className={collapsed ? classes.hidden : classes.brandText}>
							<div className={classes.appTitle}>{t("app.title")}</div>
							<div className={classes.appDescription}>
								{t("app.description")}
							</div>
						</div>
					</div>
					<button
						type="button"
						className={collapsed ? classes.hidden : classes.collapseButton}
						aria-label={t("nav.collapse")}
						aria-expanded={!collapsed}
						onClick={handleCollapseClick}
					>
						<ChevronRight size={16} strokeWidth={1.65} aria-hidden />
					</button>
				</div>
				<nav className={classes.nav} aria-label={t("nav.label")}>
					{navGroups.map((group) => (
						<div key={group.id} className={classes.group}>
							<div
								className={collapsed ? classes.hidden : classes.groupLabelWrap}
							>
								<span className={classes.groupLabel}>{t(group.labelKey)}</span>
							</div>
							{group.items.map((item) => (
								<NavItemLink key={item.to} item={item} collapsed={collapsed} />
							))}
						</div>
					))}
				</nav>
			</div>
			<div className={classes.bottom}>
				<div className={collapsed ? classes.hidden : classes.version}>
					{versionText}
				</div>
				<div className={classes.footer}>
					<NavItemLink item={settingsItem} collapsed={collapsed} />
				</div>
			</div>
		</aside>
	);
};
