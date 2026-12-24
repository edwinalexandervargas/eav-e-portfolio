import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (npm run test:e2e): a real browser against a production build.
// First time on a new computer, install the browser with: npx playwright install chromium
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:4322" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // vite preview, not astro preview: Astro runs in the background when an AI agent starts it
    command: "npm run build && npx vite preview --outDir dist --port 4322 --strictPort",
    url: "http://localhost:4322",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
