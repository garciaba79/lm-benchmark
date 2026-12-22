import { Info } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import classes from "./HelpPopover.module.css";

interface HelpPopoverProps {
	label: string;
	title: string;
	dialogLabel?: string;
	align?: "start" | "end";
	variant?: "shortcuts" | "columns" | "stats";
	children: ReactNode;
}

export const HelpPopover = ({
	label,
	title,
	dialogLabel,
	align = "start",
	variant = "stats",
	children,
}: HelpPopoverProps) => {
	const [open, setOpen] = useState(false);
	const buttonRef = useRef<HTMLButtonElement>(null);
	const panelRef = useRef<HTMLDivElement>(null);
	const panelId = useId();

	useEffect(() => {
		if (!open) {
			return;
		}
		const onPointer = (event: PointerEvent): void => {
			const target = event.target;
			if (!(target instanceof Node)) {
				return;
			}
			if (buttonRef.current?.contains(target)) {
				return;
			}
			if (panelRef.current?.contains(target)) {
				return;
			}
			setOpen(false);
		};
		const onKey = (event: KeyboardEvent): void => {
			if (event.key !== "Escape") {
				return;
			}
			event.stopPropagation();
			setOpen(false);
			buttonRef.current?.focus();
		};
		document.addEventListener("pointerdown", onPointer);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("pointerdown", onPointer);
			document.removeEventListener("keydown", onKey);
		};
	}, [open]);

	const handleToggle = (): void => {
		setOpen((current) => !current);
	};

	const panelNames = [classes.panel, classes[variant]];
	if (align === "end") {
		panelNames.push(classes.panelEnd);
	}
	const panelClass = panelNames.join(" ");

	return (
		<div className={classes.wrap}>
			<button
				ref={buttonRef}
				type="button"
				className={classes.button}
				aria-label={label}
				title={label}
				aria-expanded={open}
				aria-controls={panelId}
				onClick={handleToggle}
			>
				<Info size={14} strokeWidth={1.65} aria-hidden />
			</button>
			{open ? (
				<div
					ref={panelRef}
					id={panelId}
					className={panelClass}
					role="dialog"
					aria-label={dialogLabel ?? label}
				>
					<div className={classes.title}>{title}</div>
					{children}
				</div>
			) : null}
		</div>
	);
};
