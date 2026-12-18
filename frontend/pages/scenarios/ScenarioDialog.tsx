import { type KeyboardEvent, useEffect, useRef } from "react";
import classes from "./scenarios.module.css";

interface ScenarioDialogProps {
	title: string;
	body: string;
	confirmLabel: string;
	cancelLabel: string;
	danger?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}

export const ScenarioDialog = ({
	title,
	body,
	confirmLabel,
	cancelLabel,
	danger = false,
	onConfirm,
	onCancel,
}: ScenarioDialogProps) => {
	const cancelRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		cancelRef.current?.focus();
	}, []);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
		if (event.key === "Escape") {
			onCancel();
		}
	};

	const confirmClass = danger
		? `${classes.dialogConfirm} ${classes.dialogDanger}`
		: classes.dialogConfirm;

	return (
		<div className={classes.overlay}>
			<div
				className={classes.dialog}
				role="dialog"
				aria-modal="true"
				aria-labelledby="scenario-dialog-title"
				onKeyDown={handleKeyDown}
			>
				<h2 id="scenario-dialog-title" className={classes.dialogTitle}>
					{title}
				</h2>
				<p className={classes.dialogBody}>{body}</p>
				<div className={classes.dialogActions}>
					<button
						ref={cancelRef}
						type="button"
						className={classes.dialogCancel}
						onClick={onCancel}
					>
						{cancelLabel}
					</button>
					<button type="button" className={confirmClass} onClick={onConfirm}>
						{confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
};
