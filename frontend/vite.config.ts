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
			"/api": "http://127.0.0.1:8787",
		},
	},
});
