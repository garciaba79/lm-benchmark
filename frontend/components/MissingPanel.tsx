import { List } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { ListScroll } from "./ListScroll.tsx";
import classes from "./missingPanel.module.css";

export interface MissingPanelRow {
	id: string;
	name: string;
	items: string[];
}

interface MissingPanelParts {
	button: ReactNode;
	panel: ReactNode | null;
}

interface MissingPanelProps {
	buttonName: string;
	heading: string;
	longLine: (count: number) => string;
	completeLine: string;
	rows: MissingPanelRow[];
	done: boolean;
	children: (parts: MissingPanelParts) => ReactNode;
}

const nameLimit = 7;

export const MissingPanel = ({
	buttonName,
	heading,
	longLine,
	completeLine,
	rows,
	done,
	children,
}: MissingPanelProps) => {
	const [open, setOpen] = useState(false);
	const panelId = useId();

	const handleToggle = (): void => {
		setOpen((current) => !current);
	};

	const button = (
		<button
			type="button"
			className={classes.button}
			aria-label={buttonName}
			title={buttonName}
			aria-expanded={open}
			aria-controls={panelId}
			onClick={handleToggle}
		>
			<List size={14} strokeWidth={1.65} aria-hidden />
		</button>
	);

	const panel = open ? (
		<section id={panelId} className={classes.panel} aria-label={buttonName}>
			<h2 className={classes.heading}>{heading}</h2>
			<ListScroll className={classes.scroll} maxHeight={180}>
				<div className={classes.list}>
					{done ? (
						<p className={classes.line}>{completeLine}</p>
					) : (
						rows.map((row) => (
							<p key={row.id} className={classes.line}>
								<span className={classes.name}>{row.name}</span>
								{" — "}
								{rowDetail(row, longLine)}
							</p>
						))
					)}
				</div>
			</ListScroll>
		</section>
	) : null;

	return children({ button, panel });
};

const rowDetail = (
	row: MissingPanelRow,
	longLine: (count: number) => string,
): string => {
	if (row.items.length > nameLimit) {
		return longLine(row.items.length);
	}
	return row.items.join(", ");
};
