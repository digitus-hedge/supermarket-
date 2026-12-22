import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });
const baseURL = process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100";

/**
 * Runs against a production build and a seeded Supabase:
 *   npm run seed && npm run build && npm run test:e2e
 * Set E2E_BASE_URL to test a deployed site. The tests change demo data.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  workers: 3,
  forbidOnly: !!process.env.CI,
  reporter: [["list"]],
  use: { baseURL, ...devices["Desktop Chrome"], trace: "retain-on-failure", timezoneId: "Asia/Kolkata", locale: "en-IN" },
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: "npx next start -H 127.0.0.1 -p 3100", url: `${baseURL}/login`, reuseExistingServer: !process.env.CI,
  },
});
