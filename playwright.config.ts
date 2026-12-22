import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

import { defineConfig, devices } from "@playwright/test";

/**
 * Local only: it needs the real local backend (API, worker, consumer, Mailpit) with the
 * dev accounts. One test at a time, because the backend limits sign-ins by address.
 */
export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  outputDir: "test-results",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 30_000 },
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "yarn dev",
    url: "http://localhost:3000/login",
    reuseExistingServer: true,
    timeout: 120_000,
    // Never the owner's .env.local: these win over it.
    env: parseEnv(readFileSync(".env.example", "utf8")) as Record<
      string,
      string
    >,
  },
});
