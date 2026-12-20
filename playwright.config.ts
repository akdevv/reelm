import { defineConfig, devices } from "playwright/test";

/**
 * A real browser against the real app; only Resend and TMDB are faked.
 * Own ports, so `pnpm dev` can keep running:
 *   :8790  tests/e2e/fake-upstream.mjs
 *   :8788  wrangler, with a fresh D1 in .wrangler/e2e each run
 *   :5174  Vite, proxying /api to :8788
 */
const API = 8788;
const WEB = 5174;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  // More and local wrangler starts returning 502s.
  workers: 3,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Sign-up, confirm and sign-in take several slow local round trips.
  timeout: 60_000,
  expect: { timeout: 8_000 },
  use: {
    baseURL: `http://localhost:${WEB}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node tests/e2e/fake-upstream.mjs",
      url: "http://localhost:8790/__mails",
      reuseExistingServer: false,
    },
    {
      command: [
        "rm -rf .wrangler/e2e",
        "mkdir -p apps/web/dist",
        "wrangler d1 migrations apply DB --local --persist-to .wrangler/e2e",
        `wrangler dev --port ${API} --inspector-port 9330 --persist-to .wrangler/e2e --env-file tests/e2e/.env.e2e`,
      ].join(" && "),
      url: `http://localhost:${API}/health`,
      stdout: "pipe",
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `pnpm --filter @reelm/web exec vite --port ${WEB} --strictPort`,
      url: `http://localhost:${WEB}`,
      env: { API_PORT: String(API) },
      reuseExistingServer: false,
    },
  ],
});
