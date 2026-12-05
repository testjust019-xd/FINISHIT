import { defineConfig } from "@playwright/test";

// E2E_URL points the tests at an already running app; otherwise the dev server is started.
const url = process.env.E2E_URL;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  use: { baseURL: url ?? "http://127.0.0.1:5173" },
  webServer: url ? undefined : { command: "npm run dev -- --port 5173 --strictPort", url: "http://127.0.0.1:5173", reuseExistingServer: !process.env.CI },
});
