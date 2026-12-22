import {
	type FocusEvent as ReactFocusEvent,
	type KeyboardEvent as ReactKeyboardEvent,
	useEffect,
	useRef,
	useState,
} from "react";

interface ListFocus {
	focusId: string | null;
	setBody: (node: HTMLTableSectionElement | null) => void;
	onKeyDown: (event: ReactKeyboardEvent<HTMLTableSectionElement>) => void;
	onFocus: (event: ReactFocusEvent<HTMLTableSectionElement>) => void;
	onBlur: (event: ReactFocusEvent<HTMLTableSectionElement>) => void;
	armFocus: (id: string) => void;
	focusRow: (id: string) => void;
}

export const useListFocus = (
	visibleIds: readonly string[],
	enabled: boolean,
	onToggle: (id: string) => void,
): ListFocus => {
	const [focusId, setFocusId] = useState<string | null>(null);
	const focusRef = useRef<string | null>(null);
	const bodyRef = useRef<HTMLTableSectionElement | null>(null);
	const visibleKey = visibleIds.join("\n");

	useEffect(() => {
		if (!enabled) {
			focusRef.current = null;
			setFocusId(null);
			return;
		}
		const ids = visibleKey ? visibleKey.split("\n") : [];
		if (ids.length === 0) {
			focusRef.current = null;
			setFocusId(null);
			if (document.activeElement === bodyRef.current) {
				bodyRef.current?.blur();
			}
			return;
		}
		setFocusId((current) => {
			if (current && ids.includes(current)) {
				return current;
			}
			if (document.activeElement !== bodyRef.current) {
				focusRef.current = null;
				return null;
			}
			const first = ids[0] ?? null;
			focusRef.current = first;
			return first;
		});
	}, [enabled, visibleKey]);

	useEffect(() => {
		const body = bodyRef.current;
		if (!enabled || !focusId || !body) {
			return;
		}
		const row = body.querySelector<HTMLElement>(
			`[data-row-id="${CSS.escape(focusId)}"]`,
		);
		row?.scrollIntoView({ block: "nearest" });
	}, [enabled, focusId]);

	const remember = (id: string): void => {
		focusRef.current = id;
		setFocusId(id);
	};

	const onKeyDown = (
		event: ReactKeyboardEvent<HTMLTableSectionElement>,
	): void => {
		if (!enabled) {
			return;
		}
		bodyRef.current = event.currentTarget;
		const target = event.target;
		if (target instanceof Element && target.closest("a, button, input")) {
			return;
		}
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
			onToggle(id);
			return;
		}
		const delta = event.key === "ArrowDown" ? 1 : -1;
		const start = index < 0 ? (delta > 0 ? -1 : visibleIds.length) : index;
		const nextIndex = Math.min(
			visibleIds.length - 1,
			Math.max(0, start + delta),
		);
		const nextId = visibleIds[nextIndex] ?? "";
		remember(nextId);
	};

	const onFocus = (event: ReactFocusEvent<HTMLTableSectionElement>): void => {
		if (!enabled) {
			return;
		}
		bodyRef.current = event.currentTarget;
		if (visibleIds.length === 0) {
			return;
		}
		const pending = focusRef.current;
		if (pending && visibleIds.includes(pending)) {
			setFocusId(pending);
			return;
		}
		const first = visibleIds[0] ?? null;
		focusRef.current = first;
		setFocusId(first);
	};

	const onBlur = (event: ReactFocusEvent<HTMLTableSectionElement>): void => {
		if (!enabled) {
			return;
		}
		const next = event.relatedTarget;
		if (next instanceof Node && event.currentTarget.contains(next)) {
			return;
		}
		focusRef.current = null;
		setFocusId(null);
	};

	const setBody = (node: HTMLTableSectionElement | null): void => {
		bodyRef.current = node;
	};

	const armFocus = (id: string): void => {
		if (!enabled) {
			return;
		}
		remember(id);
	};

	const focusRow = (id: string): void => {
		if (!enabled) {
			return;
		}
		remember(id);
		bodyRef.current?.focus();
	};

	return { focusId, setBody, onKeyDown, onFocus, onBlur, armFocus, focusRow };
};
