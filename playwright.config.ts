import { defineConfig } from "@playwright/test";

// E2E_URL points the tests at an already running app; otherwise the dev server is started.
const url = process.env.E2E_URL;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  use: { baseURL: url ?? "http://127.0.0.1:5174" },
  webServer: url ? undefined : [
    { command: "node e2e/fake-ai.mjs", port: 3999, reuseExistingServer: false },
    // A separate port and fake credentials: the tests never use your real .env.
    { command: "npm run dev -- --port 5174 --strictPort", url: "http://127.0.0.1:5174", reuseExistingServer: false, env: { FINISHIT_AI_BASE_URL: "http://127.0.0.1:3999/v1", FINISHIT_AI_KEY: "test-key", FINISHIT_AI_MODEL: "auto" } },
  ],
});
