import { applyD1Migrations, env } from "cloudflare:test";
import { afterEach, beforeEach, vi } from "vitest";

await applyD1Migrations(env.DB, env.MIGRATIONS);

// No test may reach the network; stubTmdb() replaces this. SELF is unaffected.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn((input: RequestInfo | URL) => {
      throw new Error(`unexpected network call in a test: ${String(input)}`);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());
