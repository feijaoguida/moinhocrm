import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45_000,
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:3100",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "pnpm exec next start -p 3100",
        url: "http://localhost:3100/api/health",
        reuseExistingServer: false,
        timeout: 60_000,
        env: {
          ...process.env,
          STORAGE_PRISMA_DATABASE_URL: "",
          STORAGE_POSTGRES_URL: "",
          STORAGE_DATABASE_URL: "",
          STORAGE_DATABASE_URL_POOLED: "",
        },
      },
});
