import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run start -- -p 3100",
    url: "http://127.0.0.1:3100/",
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    env: {
      MANUAL_LICENSES: "true",
      MANUAL_LICENSE_PUBLIC_KEY:
        "MCowBQYDK2VwAyEAmNiu7erA3Y6if5GlPd4jPVq_dKzqaM0h8l9EDCwTduw",
      BILLING_SALES_EMAIL: "sales@dahka.test",
      BILLING_WHATSAPP_NUMBER: "213555123456",
      BILLING_ENFORCEMENT: "true",
    },
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 5"] } },
  ],
});
