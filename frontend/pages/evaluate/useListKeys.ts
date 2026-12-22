import {
	type FocusEvent as ReactFocusEvent,
	type KeyboardEvent as ReactKeyboardEvent,
	useEffect,
	useRef,
	useState,
} from "react";

interface ListKeyResult {
	focusId: string | null;
	onKeyDown: (event: ReactKeyboardEvent<HTMLTableSectionElement>) => void;
	onFocus: (event: ReactFocusEvent<HTMLTableSectionElement>) => void;
	onBlur: () => void;
}

export const useListKeys = (
	visibleIds: readonly string[],
	checked: readonly string[],
	onChecked: (next: string[]) => void,
): ListKeyResult => {
	const [focusId, setFocusId] = useState<string | null>(null);
	const anchorRef = useRef<string | null>(null);
	const bodyRef = useRef<HTMLTableSectionElement | null>(null);
	const visibleKey = visibleIds.join("\n");

	useEffect(() => {
		const ids = visibleKey ? visibleKey.split("\n") : [];
		if (ids.length === 0) {
			setFocusId(null);
			if (document.activeElement === bodyRef.current) {
				bodyRef.current?.blur();
			}
			return;
		}
		setFocusId((current) => {
			if (!current || ids.includes(current)) {
				return current;
			}
			if (document.activeElement !== bodyRef.current) {
				return null;
			}
			return ids[0] ?? null;
		});
	}, [visibleKey]);

	const onKeyDown = (
		event: ReactKeyboardEvent<HTMLTableSectionElement>,
	): void => {
		bodyRef.current = event.currentTarget;
		if (event.key === "Escape") {
			event.preventDefault();
			event.currentTarget.blur();
			return;
		}
		if (
			event.key !== "ArrowDown" &&
			event.key !== "ArrowUp" &&
			event.key !== " "
		) {
			return;
		}
		event.preventDefault();
		if (visibleIds.length === 0) {
			return;
		}
		const index = focusId ? visibleIds.indexOf(focusId) : -1;
		if (event.key === " ") {
			if (index < 0) {
				return;
			}
			const id = visibleIds[index] ?? "";
			onChecked(toggle(checked, id));
			anchorRef.current = id;
			return;
		}
		const delta = event.key === "ArrowDown" ? 1 : -1;
		const start = index < 0 ? (delta > 0 ? -1 : visibleIds.length) : index;
		const nextIndex = Math.min(
			visibleIds.length - 1,
			Math.max(0, start + delta),
		);
		const nextId = visibleIds[nextIndex] ?? "";
		setFocusId(nextId);
		if (event.shiftKey) {
			const anchor =
				anchorRef.current && visibleIds.includes(anchorRef.current)
					? anchorRef.current
					: nextId;
			anchorRef.current = anchor;
			onChecked(extendSelection(checked, visibleIds, anchor, nextId));
			return;
		}
		const visibleSet = new Set(visibleIds);
		const hidden = checked.filter((id) => !visibleSet.has(id));
		const visibleCheckedCount = checked.length - hidden.length;
		if (visibleCheckedCount <= 1) {
			onChecked([...hidden, nextId]);
			anchorRef.current = nextId;
		}
	};

	const onFocus = (event: ReactFocusEvent<HTMLTableSectionElement>): void => {
		bodyRef.current = event.currentTarget;
		if (visibleIds.length === 0) {
			return;
		}
		setFocusId((current) => {
			if (current && visibleIds.includes(current)) {
				return current;
			}
			return visibleIds[0] ?? null;
		});
	};

	const onBlur = (): void => {
		setFocusId(null);
	};

	return { focusId, onKeyDown, onFocus, onBlur };
};

const toggle = (checked: readonly string[], id: string): string[] => {
	if (checked.includes(id)) {
		return checked.filter((item) => item !== id);
	}
	return [...checked, id];
};

const extendSelection = (
	checked: readonly string[],
	visibleIds: readonly string[],
	anchor: string,
	nextId: string,
): string[] => {
	const start = visibleIds.indexOf(anchor);
	const end = visibleIds.indexOf(nextId);
	if (start < 0 || end < 0) {
		return [...checked];
	}
	const low = Math.min(start, end);
	const high = Math.max(start, end);
	const range = new Set(visibleIds.slice(low, high + 1));
	const visible = new Set(visibleIds);
	const next = checked.filter((id) => !visible.has(id) || !range.has(id));
	for (const id of range) {
		if (!next.includes(id)) {
			next.push(id);
		}
	}
	return next;
};
