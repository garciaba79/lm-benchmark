/** Same numbers as `consoleHeightLimits` in shared/types. */
export const consoleHeightMin = 280;
export const consoleHeightMax = 1800;
export const consoleHeightPageShare = 0.8;

export const consolePageMax = (pageHeight: number): number => {
	const share = Math.floor(pageHeight * consoleHeightPageShare);
	const capped = Math.min(consoleHeightMax, share);
	return Math.max(consoleHeightMin, capped);
};

export const clampConsoleHeight = (
	height: number,
	min: number,
	max: number,
): number => {
	if (height < min) {
		return min;
	}
	if (height > max) {
		return max;
	}
	return Math.round(height);
};
