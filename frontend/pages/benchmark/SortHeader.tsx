import classes from "./benchmark.module.css";
import type { SortDirection } from "./formatRun.ts";

interface SortHeaderProps {
	label: string;
	active: boolean;
	direction: SortDirection;
	className?: string;
	onSort: () => void;
}

export const SortHeader = ({
	label,
	active,
	direction,
	className,
	onSort,
}: SortHeaderProps) => {
	const ariaSort = sortValue(active, direction);

	return (
		<th scope="col" className={className} aria-sort={ariaSort}>
			<button type="button" className={classes.sortButton} onClick={onSort}>
				{label}
			</button>
		</th>
	);
};

const sortValue = (
	active: boolean,
	direction: SortDirection,
): "ascending" | "descending" | "none" => {
	if (!active) {
		return "none";
	}
	if (direction === "asc") {
		return "ascending";
	}
	return "descending";
};
