import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const sharedTypes = fileURLToPath(new URL("../shared/types", import.meta.url));
const rootPackagePath = fileURLToPath(
	new URL("../package.json", import.meta.url),
);
const rootPackage = JSON.parse(readFileSync(rootPackagePath, "utf8")) as {
	version: string;
};
const appVersion = rootPackage.version;

export default defineConfig({
	plugins: [react()],
	define: {
		// Bake the root package version into the bundle at build time.
		"import.meta.env.VITE_APP_VERSION": JSON.stringify(appVersion),
	},
	resolve: {
		alias: {
			"shared/types": sharedTypes,
		},
	},
	server: {
		proxy: {
			// Same port as backend/services/config.ts apiPort.
			// The event stream must not be buffered by the dev proxy.
			"/api": {
				target: "http://127.0.0.1:8787",
				configure: (proxy) => {
					proxy.on("proxyRes", (proxyRes, request) => {
						if (request.url?.includes("/events/stream")) {
							proxyRes.headers["cache-control"] = "no-cache";
							proxyRes.headers["x-accel-buffering"] = "no";
						}
					});
				},
			},
		},
	},
});
