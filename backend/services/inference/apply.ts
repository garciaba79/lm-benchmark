/**
 * Load fields go on POST /api/v1/models/load.
 * Every other override is a chat field and is sent on the completion request.
 * A key that is absent is left unset so LM Studio keeps its own value.
 */

const loadFieldKeys = new Set([
	"context_length",
	"eval_batch_size",
	"flash_attention",
	"num_experts",
	"offload_kv_cache_to_gpu",
]);

export function isLoadField(key: string): boolean {
	return loadFieldKeys.has(key);
}

export function applyLoadFields(
	body: Record<string, unknown>,
	inference: Record<string, unknown>,
): void {
	for (const key of loadFieldKeys) {
		if (!(key in inference)) {
			continue;
		}
		const value = inference[key];
		if (value === null || value === undefined) {
			continue;
		}
		if (key === "context_length") {
			if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
				continue;
			}
		}
		body[key] = value;
	}
}
