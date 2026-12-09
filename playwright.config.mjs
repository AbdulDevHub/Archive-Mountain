import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: { baseURL: "http://localhost:4180/", ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
  webServer: { command: "node tools/serve.mjs . 4180", url: "http://localhost:4180/", reuseExistingServer: true },
})
