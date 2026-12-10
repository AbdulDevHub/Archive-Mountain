import { defineConfig, devices } from "@playwright/test"

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  fullyParallel: true,
  workers: 4,
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4180/",
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
    // Use the real GPU where there is one, so marbled covers render as fast as in Chrome.
    launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] },
  },
  webServer: { command: "node tools/serve.mjs . 4180", url: "http://localhost:4180/", reuseExistingServer: true },
})
