import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import classes from "./List.module.css";

interface ListIconButtonProps {
	label: string;
	title?: string;
	pressed?: boolean;
	disabled?: boolean;
	/** Accent color, used for a pinned or selected action. */
	accent?: boolean;
	/** Destructive action, such as delete. */
	danger?: boolean;
	onClick: () => void;
	children: ReactNode;
}

export const ListIconButton = ({
	label,
	title,
	pressed,
	disabled,
	accent,
	danger,
	onClick,
	children,
}: ListIconButtonProps) => {
	const names = [classes.iconButton];
	if (accent) {
		names.push(classes.accent);
	}
	if (danger) {
		names.push(classes.danger);
	}

	const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
		onClick();
	};

	const handleDoubleClick = (event: MouseEvent<HTMLButtonElement>): void => {
		event.stopPropagation();
	};

	return (
		<button
			type="button"
			className={names.join(" ")}
			disabled={disabled}
			aria-pressed={pressed}
			aria-label={label}
			title={title ?? label}
			onClick={handleClick}
			onDoubleClick={handleDoubleClick}
		>
			{children}
		</button>
	);
};

interface ListIconLinkProps {
	to: string;
	label: string;
	title?: string;
	children: ReactNode;
}

export const ListIconLink = ({
	to,
	label,
	title,
	children,
}: ListIconLinkProps) => {
	const handleClick = (event: MouseEvent<HTMLAnchorElement>): void => {
		event.stopPropagation();
	};

	const handleDoubleClick = (event: MouseEvent<HTMLAnchorElement>): void => {
		event.stopPropagation();
	};

	return (
		<Link
			className={classes.iconButton}
			to={to}
			aria-label={label}
			title={title ?? label}
			onClick={handleClick}
			onDoubleClick={handleDoubleClick}
		>
			{children}
		</Link>
	);
};
