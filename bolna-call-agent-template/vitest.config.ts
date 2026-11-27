import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import { fakeBolna } from "./test/fakeBolna";

process.env.BOLNA_API_KEY ??= "test-bolna-key";
process.env.BOLNA_AGENT_ID ??= "test-agent-id";
process.env.APP_TOKEN ??= "test-app-token";

export default defineConfig({
	plugins: [
		cloudflareTest({
			remoteBindings: false,
			wrangler: {
				configPath: "./wrangler.jsonc",
			},
			miniflare: {
				outboundService: fakeBolna,
				bindings: {
					BOLNA_API_BASE: "https://api.bolna.test",
					BOLNA_API_KEY: "test-bolna-key",
					BOLNA_AGENT_ID: "test-agent-id",
					APP_TOKEN: "test-app-token",
				},
			},
		}),
	],
	test: {
		include: ["test/**/*.test.ts"],
	},
});
