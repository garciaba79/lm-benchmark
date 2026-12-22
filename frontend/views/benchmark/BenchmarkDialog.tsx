import { type KeyboardEvent, useEffect, useRef } from "react";
import classes from "./benchmark.module.css";

interface BenchmarkDialogProps {
	title: string;
	body: string;
	confirmLabel: string;
	cancelLabel: string;
	onConfirm: () => void;
	onCancel: () => void;
}

export const BenchmarkDialog = ({
	title,
	body,
	confirmLabel,
	cancelLabel,
	onConfirm,
	onCancel,
}: BenchmarkDialogProps) => {
	const cancelRef = useRef<HTMLButtonElement>(null);

	useEffect(() => {
		cancelRef.current?.focus();
	}, []);

	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
		if (event.key === "Escape") {
			onCancel();
		}
	};

	return (
		<div className={classes.overlay}>
			<div
				className={classes.dialog}
				role="dialog"
				aria-modal="true"
				aria-labelledby="benchmark-dialog-title"
				onKeyDown={handleKeyDown}
			>
				<h2 id="benchmark-dialog-title" className={classes.dialogTitle}>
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
					<button
						type="button"
						className={classes.dialogConfirm}
						onClick={onConfirm}
					>
						{confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
};
