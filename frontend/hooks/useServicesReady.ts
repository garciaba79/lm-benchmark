import { useDataReady } from "./useDataReady.ts";

/**
 * True when the data server, MongoDB, and LM Studio are all up.
 * Unknown and down both count as not ready.
 */
export const useServicesReady = (): boolean | null => {
	return useDataReady(true);
};
