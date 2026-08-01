import { fileURLToPath } from "node:url";

import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-pool-workers";
import { defineConfig } from "vitest/config";

// The same migrations that ship, so a breaking schema change fails here.
const migrations = await readD1Migrations("./drizzle");

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          MIGRATIONS: migrations,
          // Every TMDB call is stubbed; a real key is never needed.
          TMDB_API_KEY: "test-key",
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
