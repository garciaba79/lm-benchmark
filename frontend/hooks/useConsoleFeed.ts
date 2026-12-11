import { useCallback, useEffect, useRef, useState } from "react";
import type { ConsoleFilterSetting } from "shared/types";
import {
	type CachedStatus,
	readConsoleCache,
	writeConsoleCache,
} from "../code/consoleCache.ts";
import {
	isFeedFrame,
	messageFromFrame,
	statusFromFrame,
} from "../code/consoleMap.ts";
import {
	reportConsoleError,
	setConsoleReporter,
} from "../code/consoleReport.ts";
import type {
	ConsoleFilter,
	ConsoleMessage,
	ConsoleSection,
} from "../console/types.ts";

const openKey = "lm-benchmark.console.open";
const cacheLimit = 400;

const readOpen = (): boolean => {
	try {
		return localStorage.getItem(openKey) === "true";
	} catch {
		return false;
	}
};

export const useConsoleFeed = (
	defaultFilter: ConsoleFilterSetting,
): {
	messages: ConsoleMessage[];
	status: CachedStatus;
	open: boolean;
	filter: ConsoleFilter;
	setOpen: (open: boolean) => void;
	setFilter: (filter: ConsoleFilter) => void;
	clear: (section: ConsoleSection) => void;
	clearAll: () => void;
	loadBody: (id: string) => void;
} => {
	const cache = useRef(readConsoleCache());
	const [messages, setMessages] = useState<ConsoleMessage[]>(
		cache.current.messages,
	);
	const [status, setStatus] = useState<CachedStatus>(
		cache.current.status ?? { tone: "ready", detail: "" },
	);
	const statusRef = useRef(status);
	statusRef.current = status;
	const [open, setOpenState] = useState(readOpen);
	const [filter, setFilter] = useState<ConsoleFilter>(defaultFilter);
	const appliedFilter = useRef(defaultFilter);
	const timer = useRef<number | null>(null);

	const remember = useCallback(
		(nextMessages: ConsoleMessage[], nextStatus: CachedStatus) => {
			if (timer.current !== null) {
				window.clearTimeout(timer.current);
			}
			timer.current = window.setTimeout(() => {
				writeConsoleCache({ messages: nextMessages, status: nextStatus });
			}, 200);
		},
		[],
	);

	const accept = useCallback(
		(incoming: ConsoleMessage[], nextStatus?: CachedStatus | null) => {
			if (nextStatus) {
				statusRef.current = nextStatus;
				setStatus(nextStatus);
			}
			setMessages((current) => {
				const merged = mergeMessages(current, incoming);
				remember(merged, statusRef.current);
				return merged;
			});
		},
		[remember],
	);

	useEffect(() => {
		if (appliedFilter.current === defaultFilter) {
			return;
		}
		appliedFilter.current = defaultFilter;
		setFilter(defaultFilter);
	}, [defaultFilter]);

	useEffect(() => {
		setConsoleReporter((message) => {
			accept([message]);
			void postEvent(message);
		});
		return () => {
			setConsoleReporter(null);
		};
	}, [accept]);

	useEffect(() => {
		const onError = (event: ErrorEvent): void => {
			reportConsoleError(event.error ?? event.message);
		};
		const onRejection = (event: PromiseRejectionEvent): void => {
			reportConsoleError(event.reason);
		};
		window.addEventListener("error", onError);
		window.addEventListener("unhandledrejection", onRejection);
		return () => {
			window.removeEventListener("error", onError);
			window.removeEventListener("unhandledrejection", onRejection);
		};
	}, []);

	useEffect(() => {
		let active = true;
		const source = new EventSource("/api/events/stream");
		source.onmessage = (event) => {
			applyFrame(event.data, accept);
		};
		void fetch("/api/events?limit=200")
			.then(async (response) => {
				if (!response.ok) {
					throw new Error("console history request failed");
				}
				return response.json() as Promise<unknown>;
			})
			.then((body) => {
				if (!active || !Array.isArray(body)) {
					return;
				}
				const incoming: ConsoleMessage[] = [];
				for (const item of body) {
					if (!isFeedFrame(item)) {
						continue;
					}
					const message = messageFromFrame(item);
					if (message) {
						incoming.push(message);
					}
				}
				if (incoming.length > 0) {
					accept(incoming);
				}
			})
			.catch((error: unknown) => {
				if (active) {
					reportConsoleError(error);
				}
			});
		return () => {
			active = false;
			source.close();
		};
	}, [accept]);

	const setOpen = (next: boolean): void => {
		setOpenState(next);
		try {
			localStorage.setItem(openKey, next ? "true" : "false");
		} catch {
			return;
		}
	};

	const clear = (section: ConsoleSection): void => {
		dismiss(section);
	};

	const clearAll = (): void => {
		dismiss("all");
	};

	const dismiss = (section: ConsoleSection | "all"): void => {
		setMessages((current) => {
			const next = current.map((message) =>
				section === "all" || matches(message, section)
					? { ...message, dismissed: true }
					: message,
			);
			if (timer.current !== null) {
				window.clearTimeout(timer.current);
				timer.current = null;
			}
			writeConsoleCache({ messages: next, status: statusRef.current });
			return next;
		});
		void fetch("/api/events/clear", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ section }),
		}).catch((error: unknown) => {
			reportConsoleError(error);
		});
	};

	const loadBody = (id: string): void => {
		void fetch(`/api/events/${id}`)
			.then(async (response) => {
				if (!response.ok) {
					return null;
				}
				return response.json() as Promise<unknown>;
			})
			.then((body) => {
				if (!isFeedFrame(body) || !body.body) {
					return;
				}
				setMessages((current) => {
					const next = current.map((message) =>
						message.id === id
							? { ...message, body: body.body ?? undefined, bodyOmitted: false }
							: message,
					);
					remember(next, status);
					return next;
				});
			})
			.catch((error: unknown) => {
				reportConsoleError(error);
			});
	};

	return {
		messages,
		status,
		open,
		filter,
		setOpen,
		setFilter,
		clear,
		clearAll,
		loadBody,
	};
};

const applyFrame = (
	raw: string,
	accept: (messages: ConsoleMessage[], status?: CachedStatus | null) => void,
): void => {
	try {
		const parsed: unknown = JSON.parse(raw);
		if (!isFeedFrame(parsed)) {
			return;
		}
		const nextStatus = statusFromFrame(parsed);
		const message = messageFromFrame(parsed);
		accept(message ? [message] : [], nextStatus);
	} catch {
		return;
	}
};

const mergeMessages = (
	current: ConsoleMessage[],
	incoming: ConsoleMessage[],
): ConsoleMessage[] => {
	const byId = new Map<string, ConsoleMessage>();
	for (const message of current) {
		byId.set(message.id, message);
	}
	for (const message of incoming) {
		const existing = byId.get(message.id);
		if (existing?.dismissed) {
			continue;
		}
		byId.set(
			message.id,
			existing
				? { ...message, ...existing, body: existing.body ?? message.body }
				: message,
		);
	}
	return [...byId.values()]
		.sort((left, right) => left.timestamp.localeCompare(right.timestamp))
		.slice(-cacheLimit);
};

const matches = (message: ConsoleMessage, section: ConsoleSection): boolean => {
	if (section === "info") {
		return message.level === "info" || message.level === "debug";
	}
	return message.level === "warn" || message.level === "error";
};

const postEvent = async (message: ConsoleMessage): Promise<void> => {
	if (message.level !== "error" && message.level !== "warn") {
		return;
	}
	try {
		const response = await fetch("/api/events", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				id: message.id,
				level: message.level,
				source: "frontend",
				kind: message.kind,
				summary: message.text,
				body: message.body ?? null,
				stack: message.stack ?? null,
				keep: true,
			}),
		});
		if (!response.ok) {
			return;
		}
	} catch {
		// A failed report must not become another console error.
	}
};
