#!/usr/bin/env node
/**
 * Re-import the old movies-archive prototype dump into reelm, then refetch TMDB
 * metadata so posters, runtimes and season counts exist.
 *
 *   node scripts/import-archive.mjs <items.json> [--api URL] [--concurrency N] [--skip-refresh]
 *   node scripts/import-archive.mjs --self-check
 *
 * Runs the API's own /api/import and /api/meta/:key/refresh — no direct DB writes,
 * so it behaves the same against local wrangler dev and production.
 *
 * The prototype's meta.json is deliberately ignored: every field in it is
 * regenerable from TMDB, it stores posters as full URLs where the schema wants
 * bare paths, and it has no per-season episode counts (which show progress needs).
 *
 * Import runs twice on purpose. `unwatched_seasons` can only be turned into watch
 * rows once meta_season exists, and that arrives with the refresh in between.
 */

import { readFile } from "node:fs/promises";

const VALUE_FLAGS = ["--api", "--concurrency"];

const argv = process.argv.slice(2);
const has = (name) => argv.includes(`--${name}`);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? fallback : argv[i + 1];
};

export const tmdbKey = (item) => {
  const id = item.tmdbKey ?? item.id;
  if (typeof id !== "string") return null;
  const key = id.startsWith("tmdb:") ? id.slice(5) : id;
  return /^(movie|tv):\d+$/.test(key) ? key : null;
};

export async function pool(jobs, limit, work, onTick = () => {}) {
  let next = 0;
  let done = 0;
  const failed = [];

  await Promise.all(
    Array.from({ length: Math.min(limit, jobs.length) }, async () => {
      while (next < jobs.length) {
        const job = jobs[next++];
        try {
          await work(job);
        } catch (err) {
          failed.push({ job, reason: err.message });
        }
        onTick(++done, jobs.length);
      }
    }),
  );

  return failed;
}

async function main() {
  const positional = argv.filter(
    (a, i) => !a.startsWith("--") && !VALUE_FLAGS.includes(argv[i - 1]),
  );
  const file = positional[0];
  if (!file) {
    console.error(
      "usage: node scripts/import-archive.mjs <items.json> [--api URL] [--concurrency N] [--skip-refresh]",
    );
    process.exit(1);
  }

  const api = String(opt("api", "http://localhost:8787")).replace(/\/+$/, "");
  const concurrency = Number(opt("concurrency", 4)) || 4;

  const post = async (path, body) => {
    const res = await fetch(api + path, {
      method: "POST",
      ...(body === undefined
        ? {}
        : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
    const text = await res.text();
    if (!res.ok) throw new Error(`POST ${path} -> ${res.status} ${text.slice(0, 200)}`);
    return JSON.parse(text);
  };

  const raw = JSON.parse(await readFile(file, "utf8"));
  const items = Array.isArray(raw) ? raw : raw.items;
  if (!Array.isArray(items) || !items.length) throw new Error(`${file}: expected items`);
  console.log(`${items.length} items from ${file} -> ${api}`);

  const report = (label, r) => {
    console.log(`${label}: ${r.created} created, ${r.updated} updated, ${r.watches} watch rows`);
    for (const s of r.skipped ?? []) console.log(`  skipped ${s.title}: ${s.reason}`);
  };

  report("import", await post("/api/import", items));

  if (has("skip-refresh")) {
    console.log("skipped meta refresh (--skip-refresh); posters stay missing");
    return;
  }

  const keys = [...new Set(items.map(tmdbKey).filter(Boolean))];
  console.log(`refreshing meta for ${keys.length} titles (concurrency ${concurrency})`);

  const failed = await pool(
    keys,
    concurrency,
    async (key) => {
      try {
        await post(`/api/meta/${key}/refresh`);
      } catch {
        await post(`/api/meta/${key}/refresh`);
      }
    },
    (done, total) => process.stdout.write(`\r  ${done}/${total}`),
  );
  process.stdout.write("\n");

  for (const f of failed) console.log(`  meta failed ${f.job}: ${f.reason}`);
  console.log(`meta: ${keys.length - failed.length}/${keys.length} refreshed`);

  report("import (progress)", await post("/api/import", items));
}

async function selfCheck() {
  const { strict: assert } = await import("node:assert");

  assert.equal(tmdbKey({ id: "tmdb:movie:550" }), "movie:550");
  assert.equal(tmdbKey({ id: "tv:1399" }), "tv:1399");
  assert.equal(tmdbKey({ tmdbKey: "movie:1", id: "tmdb:movie:2" }), "movie:1");
  assert.equal(tmdbKey({ id: "letterboxd:fight-club" }), null);
  assert.equal(tmdbKey({ title: "no id" }), null);

  const seen = [];
  const failed = await pool([1, 2, 3, 4, 5], 2, async (n) => {
    if (n === 3) throw new Error("boom");
    seen.push(n);
  });
  assert.deepEqual(seen.sort(), [1, 2, 4, 5]);
  assert.deepEqual(failed, [{ job: 3, reason: "boom" }]);

  assert.deepEqual(await pool([], 4, async () => assert.fail("no jobs")), []);

  console.log("self-check ok");
}

await (has("self-check") ? selfCheck() : main()).catch((err) => {
  console.error(err.message);
  process.exit(1);
});
