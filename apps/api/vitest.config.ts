import { fileURLToPath } from "node:url";

import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

// The real migrations, so a breaking schema change fails here.
const migrations = await readD1Migrations("./drizzle");

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "../../wrangler.jsonc" },
      miniflare: {
        bindings: {
          MIGRATIONS: migrations,
          // TMDB is always stubbed.
          TMDB_API_KEY: "test-key",
          BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long",
          // Optional in production; tested switched on.
          GOOGLE_CLIENT_ID: "google-client",
          GOOGLE_CLIENT_SECRET: "google-secret",
          // Blank, so a dev .env can't leak in.
          PUBLIC_ORIGIN: "",
          // Mail on; fetch is stubbed per test.
          RESEND_API_KEY: "re_test",
          MAIL_FROM: "Reelm <hello@reelm.test>",
        },
      },
    }),
  ],
  // Vite ignores tsconfig paths.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    setupFiles: ["./test/setup.ts"],
  },
});
