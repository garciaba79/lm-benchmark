/**
 * Pins for one kind.
 * The view supplies the label, the current item, and what a click does.
 * `exists` false removes the pin. `"unknown"` leaves it.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import {
	type PinDocument,
	type PinKind,
	type PinRef,
	pinRefKey,
} from "shared/types";
import { reportConsoleError } from "../code/consoleReport.ts";
import {
	clearPins,
	deletePin,
	loadPins,
	PinsRequestError,
	putPin,
	savePinScroll,
} from "../code/pinsApi.ts";
import { useDataReady } from "./useDataReady.ts";
import { useReloadWhenReady } from "./useReloadWhenReady.ts";

export interface PinScroll {
	read: () => number;
	write: (position: number) => void;
}

export interface UsePinsConfig {
	kind: PinKind;
	current: () => PinRef | null;
	label: (ref: PinRef) => string;
	open: (ref: PinRef) => void;
	exists: (ref: PinRef) => boolean | "unknown";
	scroll?: PinScroll;
}

export interface PinChip {
	refKey: string;
	ref: PinRef;
	label: string;
	active: boolean;
}

export interface UsePinsResult {
	pins: PinChip[];
	pinned: boolean;
	ready: boolean;
	pin: (ref?: PinRef) => void;
	unpin: (ref: PinRef) => void;
	clear: () => void;
	openPin: (ref: PinRef) => void;
}

export const usePins = (config: UsePinsConfig): UsePinsResult => {
	const configRef = useRef(config);
	configRef.current = config;
	const documentsRef = useRef<PinDocument[]>([]);
	const mounted = useRef(true);
	const dropping = useRef(new Set<string>());
	const chain = useRef(Promise.resolve());
	const [documents, setDocuments] = useState<PinDocument[]>([]);
	const [ready, setReady] = useState(false);
	documentsRef.current = documents;

	const replaceDocuments = useCallback((next: PinDocument[]): void => {
		if (!mounted.current) {
			return;
		}
		setDocuments(next);
		setReady(true);
	}, []);

	const enqueue = useCallback((task: () => Promise<void>): void => {
		chain.current = chain.current.then(task, task);
	}, []);

	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);

	const dataReady = useDataReady();
	const reloadPins = useCallback((): void => {
		void loadPins(config.kind)
			.then((pins) => {
				if (!mounted.current) {
					return;
				}
				setDocuments(pins);
				setReady(true);
			})
			.catch(() => {
				if (!mounted.current) {
					return;
				}
				setDocuments([]);
				setReady(false);
			});
	}, [config.kind]);

	useEffect(() => {
		setDocuments([]);
		setReady(false);
		reloadPins();
	}, [reloadPins]);
	useReloadWhenReady(dataReady, reloadPins);

	useEffect(() => {
		if (!ready) {
			return;
		}
		for (const key of [...dropping.current]) {
			const pin = documents.find((item) => item.refKey === key);
			if (!pin || config.exists(pin.ref) !== false) {
				dropping.current.delete(key);
			}
		}
		for (const pin of documents) {
			if (config.exists(pin.ref) !== false) {
				continue;
			}
			if (dropping.current.has(pin.refKey)) {
				continue;
			}
			dropping.current.add(pin.refKey);
			const refKey = pin.refKey;
			enqueue(async () => {
				try {
					const next = await deletePin(refKey);
					replaceDocuments(next);
				} catch (error) {
					if (error instanceof PinsRequestError && error.status === 404) {
						const remaining = documentsRef.current.filter(
							(item) => item.refKey !== refKey,
						);
						replaceDocuments(remaining);
						return;
					}
					reportConsoleError(error);
				}
			});
		}
	}, [config.exists, documents, enqueue, ready, replaceDocuments]);

	useEffect(() => {
		if (!config.scroll) {
			return;
		}
		let timer = 0;
		const onScroll = (): void => {
			window.clearTimeout(timer);
			timer = window.setTimeout(() => {
				const reader = configRef.current.scroll;
				const current = configRef.current.current();
				if (!reader || !current) {
					return;
				}
				const key = pinRefKey(configRef.current.kind, current);
				const pin = documentsRef.current.find((item) => item.refKey === key);
				if (!pin) {
					return;
				}
				const position = reader.read();
				if (!Number.isFinite(position) || position < 0) {
					return;
				}
				if (pin.scroll === position) {
					return;
				}
				enqueue(async () => {
					try {
						const next = await savePinScroll(key, position);
						replaceDocuments(next);
					} catch {
						// The next scroll pause tries again. A miss here is quiet.
					}
				});
			}, 200);
		};
		const main = document.querySelector("main");
		const target: HTMLElement | Window =
			main instanceof HTMLElement ? main : window;
		target.addEventListener("scroll", onScroll, {
			passive: true,
			capture: true,
		});
		return () => {
			window.clearTimeout(timer);
			target.removeEventListener("scroll", onScroll, { capture: true });
		};
	}, [config.scroll, enqueue, replaceDocuments]);

	const pin = useCallback(
		(ref?: PinRef): void => {
			const target = ref ?? configRef.current.current();
			if (!target) {
				return;
			}
			const kind = configRef.current.kind;
			const scroll = configRef.current.scroll?.read();
			enqueue(async () => {
				try {
					const next = await putPin({
						kind,
						ref: target,
						scroll: typeof scroll === "number" ? scroll : undefined,
					});
					replaceDocuments(next);
				} catch (error) {
					reportConsoleError(error);
				}
			});
		},
		[enqueue, replaceDocuments],
	);

	const unpin = useCallback(
		(ref: PinRef): void => {
			const refKey = pinRefKey(configRef.current.kind, ref);
			enqueue(async () => {
				try {
					const next = await deletePin(refKey);
					replaceDocuments(next);
				} catch (error) {
					if (error instanceof PinsRequestError && error.status === 404) {
						const remaining = documentsRef.current.filter(
							(item) => item.refKey !== refKey,
						);
						replaceDocuments(remaining);
						return;
					}
					reportConsoleError(error);
				}
			});
		},
		[enqueue, replaceDocuments],
	);

	const clear = useCallback((): void => {
		const kind = configRef.current.kind;
		enqueue(async () => {
			try {
				const next = await clearPins(kind);
				replaceDocuments(next);
			} catch (error) {
				reportConsoleError(error);
			}
		});
	}, [enqueue, replaceDocuments]);

	const openPin = useCallback((ref: PinRef): void => {
		const reader = configRef.current.scroll;
		configRef.current.open(ref);
		if (!reader) {
			return;
		}
		const key = pinRefKey(configRef.current.kind, ref);
		const pinDocument = documentsRef.current.find(
			(item) => item.refKey === key,
		);
		if (!pinDocument || pinDocument.scroll === null) {
			return;
		}
		const position = pinDocument.scroll;
		requestAnimationFrame(() => {
			reader.write(position);
		});
	}, []);

	const currentRef = config.current();
	const currentKey = currentRef ? pinRefKey(config.kind, currentRef) : null;
	const pins = documents.map((pinDocument) => ({
		refKey: pinDocument.refKey,
		ref: pinDocument.ref,
		label: config.label(pinDocument.ref),
		active: pinDocument.refKey === currentKey,
	}));
	const pinned =
		currentKey !== null &&
		documents.some((pinDocument) => pinDocument.refKey === currentKey);

	return { pins, pinned, ready, pin, unpin, clear, openPin };
};
