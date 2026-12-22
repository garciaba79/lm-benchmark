import { ChevronDown } from "lucide-react";
import { type ChangeEvent, useId, useState } from "react";
import classes from "./inference.module.css";

export interface SearchOption {
	id: string;
	label: string;
}

interface SearchSelectProps {
	label: string;
	placeholder: string;
	empty: string;
	value: string;
	options: readonly SearchOption[];
	onChange: (id: string) => void;
}

export const SearchSelect = ({
	label,
	placeholder,
	empty,
	value,
	options,
	onChange,
}: SearchSelectProps) => {
	const listId = useId();
	const [open, setOpen] = useState(false);
	const [typed, setTyped] = useState(false);
	const [query, setQuery] = useState("");
	const selected = options.find((option) => option.id === value) ?? null;
	const text = open && typed ? query : (selected?.label ?? "");
	const needle = typed ? query.trim().toLowerCase() : "";
	const matches = options.filter((option) => {
		if (!needle) {
			return true;
		}
		const haystack = `${option.label} ${option.id}`.toLowerCase();
		return haystack.includes(needle);
	});

	const handleFocus = (): void => {
		setOpen(true);
		setTyped(false);
		setQuery("");
	};

	const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
		setOpen(true);
		setTyped(true);
		setQuery(event.target.value);
	};

	const handleBlur = (): void => {
		setOpen(false);
		setTyped(false);
		setQuery("");
	};

	const keepFocus = (event: { preventDefault: () => void }): void => {
		event.preventDefault();
	};

	const handleSelect = (id: string): void => {
		onChange(id);
		setOpen(false);
		setTyped(false);
		setQuery("");
	};

	return (
		<div className={classes.combo}>
			<label className={classes.label} htmlFor={listId}>
				{label}
			</label>
			<div className={classes.comboField}>
				<input
					id={listId}
					className={`${classes.input} ${classes.comboInput}`}
					type="text"
					role="combobox"
					aria-expanded={open}
					aria-controls={`${listId}-menu`}
					aria-autocomplete="list"
					placeholder={placeholder}
					value={text}
					onFocus={handleFocus}
					onChange={handleChange}
					onBlur={handleBlur}
				/>
				<ChevronDown
					className={classes.chevron}
					size={15}
					strokeWidth={1.65}
					aria-hidden
				/>
			</div>
			{open ? (
				<div id={`${listId}-menu`} className={classes.menu} role="listbox">
					{matches.length === 0 ? (
						<div className={classes.optionEmpty}>{empty}</div>
					) : (
						matches.map((option) => {
							const selectedOption = option.id === value;
							const optionClass = selectedOption
								? `${classes.option} ${classes.optionOn}`
								: classes.option;
							return (
								<button
									key={option.id}
									type="button"
									role="option"
									aria-selected={selectedOption}
									className={optionClass}
									onMouseDown={keepFocus}
									onClick={() => {
										handleSelect(option.id);
									}}
								>
									{option.label}
								</button>
							);
						})
					)}
				</div>
			) : null}
		</div>
	);
};
