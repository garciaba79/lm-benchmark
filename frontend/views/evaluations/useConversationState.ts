import { useCallback, useState } from "react";

/**
 * Selected batch and open sections for one evaluation.
 * The key is the scenario id, provider, and evaluation model.
 * A different evaluation keeps its own record.
 * The default is batch 1 with every section collapsed.
 */

export interface ConversationViewState {
	batch: number;
	open: string[];
}

const storagePrefix = "lm-benchmark.conversation.";

const emptyState = (): ConversationViewState => {
	return { batch: 1, open: [] };
};

const storageKey = (
	scenarioId: string,
	provider: string,
	model: string,
): string => {
	return `${storagePrefix}${scenarioId}.${provider}.${model}`;
};

const readConversationState = (
	scenarioId: string,
	provider: string,
	model: string,
): ConversationViewState => {
	if (!scenarioId || !provider || !model) {
		return emptyState();
	}
	try {
		const raw = sessionStorage.getItem(storageKey(scenarioId, provider, model));
		if (!raw) {
			return emptyState();
		}
		const parsed: unknown = JSON.parse(raw);
		return normalizeState(parsed);
	} catch {
		return emptyState();
	}
};

const normalizeState = (value: unknown): ConversationViewState => {
	if (!value || typeof value !== "object") {
		return emptyState();
	}
	const record = value as { batch?: unknown; open?: unknown };
	const batch =
		typeof record.batch === "number" && record.batch >= 1
			? Math.floor(record.batch)
			: 1;
	const open = Array.isArray(record.open)
		? record.open.filter((item): item is string => typeof item === "string")
		: [];
	return { batch, open };
};

const writeConversationState = (
	scenarioId: string,
	provider: string,
	model: string,
	state: ConversationViewState,
): void => {
	if (!scenarioId || !provider || !model) {
		return;
	}
	sessionStorage.setItem(
		storageKey(scenarioId, provider, model),
		JSON.stringify(state),
	);
};

export const useConversationState = (
	scenarioId: string,
	provider: string,
	model: string,
) => {
	const identity = `${scenarioId}\u0000${provider}\u0000${model}`;
	const [snapshot, setSnapshot] = useState(() => {
		return {
			identity,
			state: readConversationState(scenarioId, provider, model),
		};
	});

	const state =
		snapshot.identity === identity
			? snapshot.state
			: readConversationState(scenarioId, provider, model);

	if (snapshot.identity !== identity) {
		setSnapshot({ identity, state });
	}

	const setBatch = useCallback(
		(batch: number): void => {
			setSnapshot((current) => {
				const base =
					current.identity === identity
						? current.state
						: readConversationState(scenarioId, provider, model);
				const next = { ...base, batch };
				writeConversationState(scenarioId, provider, model, next);
				return { identity, state: next };
			});
		},
		[identity, scenarioId, provider, model],
	);

	const toggle = useCallback(
		(id: string): void => {
			setSnapshot((current) => {
				const base =
					current.identity === identity
						? current.state
						: readConversationState(scenarioId, provider, model);
				const open = base.open.includes(id)
					? base.open.filter((item) => item !== id)
					: [...base.open, id];
				const next = { ...base, open };
				writeConversationState(scenarioId, provider, model, next);
				return { identity, state: next };
			});
		},
		[identity, scenarioId, provider, model],
	);

	const isOpen = useCallback(
		(id: string): boolean => {
			return state.open.includes(id);
		},
		[state.open],
	);

	return { batch: state.batch, setBatch, toggle, isOpen };
};
