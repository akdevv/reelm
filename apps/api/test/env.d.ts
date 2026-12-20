// Test-only bindings, added to the pool's Cloudflare.Env.
declare namespace Cloudflare {
  interface Env {
    /** Set in vitest.config.ts so setup.ts can migrate the test DB. */
    MIGRATIONS: { name: string; queries: string[] }[];
  }
}
