import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const sharedTypes = fileURLToPath(new URL("../shared/types", import.meta.url));

export default defineConfig({
	plugins: [react()],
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
