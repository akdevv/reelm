// The pool types `env` as Cloudflare.Env, so test-only bindings widen that.
declare namespace Cloudflare {
  interface Env {
    /** Injected by vitest.config.ts so setup.ts can migrate the test database. */
    MIGRATIONS: { name: string; queries: string[] }[];
  }
}
