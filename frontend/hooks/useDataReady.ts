import { requiredServicesReady } from "../code/serviceHealth.ts";
import { useServiceHealth } from "./useServiceHealth.ts";

/**
 * True when the data server and MongoDB are up.
 * LM Studio is required only when the caller asks for it.
 * Unknown LM Studio counts as not ready.
 */
export const useDataReady = (needsLmStudio = false): boolean | null => {
	const health = useServiceHealth();
	if (!health.checked) {
		return null;
	}
	return requiredServicesReady(health.report, needsLmStudio);
};
