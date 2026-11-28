import { fileURLToPath } from "node:url";

import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

// The same migrations that ship, so a breaking schema change fails here.
const migrations = await readD1Migrations("./drizzle");

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "../../wrangler.jsonc" },
      miniflare: {
        bindings: {
          MIGRATIONS: migrations,
          // Every TMDB call is stubbed; a real key is never needed.
          TMDB_API_KEY: "test-key",
          // Google is optional in production; the tests exercise it switched on.
          GITHUB_CLIENT_ID: "github-client",
          GITHUB_CLIENT_SECRET: "github-secret",
          GOOGLE_CLIENT_ID: "google-client",
          GOOGLE_CLIENT_SECRET: "google-secret",
          // Blanked so a developer's .dev.vars can't leak a dev origin into the tests.
          PUBLIC_ORIGIN: "",
          // Mail on, with fetch stubbed per test: the reset and verify flows need it.
          RESEND_API_KEY: "re_test",
          MAIL_FROM: "Reelm <hello@reelm.test>",
        },
      },
    }),
  ],
  // Vite doesn't read tsconfig paths; wrangler resolves these on its own.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    setupFiles: ["./test/setup.ts"],
  },
});
