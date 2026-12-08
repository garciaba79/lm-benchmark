import "@mantine/core/styles.css";
import "./index.css";
import { MantineProvider } from "@mantine/core";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";
import { BrowserRouter } from "react-router-dom";
import App from "./App.tsx";
import { i18n, i18nReady } from "./lib/i18n.ts";
import { theme } from "./theme.ts";

const rootElement = document.getElementById("root");

if (!rootElement) {
	throw new Error("Root element #root is missing.");
}

const renderApp = (): void => {
	createRoot(rootElement).render(
		<StrictMode>
			<I18nextProvider i18n={i18n}>
				<MantineProvider theme={theme} defaultColorScheme="light">
					<BrowserRouter>
						<App />
					</BrowserRouter>
				</MantineProvider>
			</I18nextProvider>
		</StrictMode>,
	);
};

void i18nReady.then(renderApp);
