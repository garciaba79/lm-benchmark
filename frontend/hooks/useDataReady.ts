import { requiredServicesReady } from "../code/serviceHealth.ts";
import { useMessenger } from "./useMessenger.ts";
import { useServiceHealth } from "./useServiceHealth.ts";

/**
 * True when the data server and MongoDB are up.
 * LM Studio is required only when the caller asks for it.
 * Unknown LM Studio counts as not ready.
 * The messenger being off also counts as not ready.
 */
export const useDataReady = (needsLmStudio = false): boolean | null => {
	const health = useServiceHealth();
	const messenger = useMessenger();
	if (!messenger.on) {
		return false;
	}
	if (!health.checked) {
		return null;
	}
	return requiredServicesReady(health.report, needsLmStudio);
};
