import { createTheme, Switch } from "@mantine/core";

const sans =
	'Geist, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
const mono =
	'Geist Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';

export const theme = createTheme({
	fontFamily: sans,
	fontFamilyMonospace: mono,
	cursorType: "pointer",
	defaultRadius: "4px",
	radius: {
		xs: "2px",
		sm: "4px",
		md: "4px",
		lg: "4px",
		xl: "4px",
	},
	headings: {
		fontFamily: sans,
		fontWeight: "500",
	},
	primaryColor: "blue",
	components: {
		Switch: Switch.extend({
			defaultProps: {
				radius: 9999,
			},
		}),
	},
});
