import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "machine-ink-site",
		compatibilityDate: "2026-11-01",
		workersDev: false,
		assets: {
			htmlHandling: "auto-trailing-slash",
			notFoundHandling: "404-page",
		},
		domains: [
			"machineink.dev",
		],
	},
});
