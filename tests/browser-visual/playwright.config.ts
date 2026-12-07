import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  workers: 1,
  reporter: [
    ["list"],
    [
      "json",
      { outputFile: process.env.BPS_BROWSER_REPORT ?? "../../docs/verification/ui-kuricova/browser-results.json" },
    ],
  ],
  outputDir: "../../test-results",
  use: {
    baseURL: "http://127.0.0.1:5190",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH,
    },
  },
  webServer: {
    command: "npx vite --config tests/browser-visual/vite.config.mjs",
    cwd: "../..",
    url: "http://127.0.0.1:5190",
    reuseExistingServer: false,
  },
});
