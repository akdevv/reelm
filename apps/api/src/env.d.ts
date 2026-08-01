/**
 * Secrets live in .dev.vars (gitignored) and `wrangler secret put`, so cf-typegen
 * can only see them on a machine that already has the file. Declaring them here
 * keeps the types correct on a fresh clone. Interface merging, so the generated
 * worker-configuration.d.ts stays authoritative for bindings.
 */
interface CloudflareBindings {
  TMDB_API_KEY: string;
}
