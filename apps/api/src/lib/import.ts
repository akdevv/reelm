import {
  parseCsv,
  ITEM_TYPES,
  STATUSES,
  type ImportJob,
  type ImportResult,
  type ItemType,
  type Status,
} from "@reelm/shared";
import { and, asc, eq, inArray, isNotNull, lt, or, sql } from "drizzle-orm";

import type { DB } from "@/db";
import { chunked } from "@/lib/chunk";
import { ingestMeta } from "@/lib/meta";
import { importChunks, importJobs, itemTags, items, meta, metaSeasons, watches } from "@/schema";

/** JSON exports are `{ exportedAt, items }`; a bare array works too. Throws on anything else. */
export function parseFile(text: string, csv: boolean): unknown[] {
  if (csv) return parseCsv(text);
  const parsed: unknown = JSON.parse(text);
  const rows =
    parsed && typeof parsed === "object" && "items" in parsed
      ? (parsed as { items: unknown }).items
      : parsed;
  if (!Array.isArray(rows)) throw new Error("expected an array of items");
  return rows;
}

const str = (v: unknown) => {
  const s = typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
  return s || null;
};

const int = (v: unknown) => {
  const s = str(v);
  // Number(null) is 0, so return early or a film's null season becomes season 0.
  if (s === null) return null;
  const n = Number(s);
  return Number.isInteger(n) ? n : null;
};

const bool = (v: unknown) => {
  if (typeof v === "boolean") return v;
  const s = str(v)?.toLowerCase();
  return s === "true" || s === "1" ? true : s === "false" || s === "0" ? false : null;
};

/** Tags come as an array (JSON) or pipe-joined (CSV). */
const list = (v: unknown) =>
  (Array.isArray(v) ? v.map(String) : (str(v)?.split(/[|,]/) ?? []))
    .map((s) => s.trim())
    .filter(Boolean);

interface Incoming {
  tmdbKey: string | null;
  type: ItemType;
  title: string;
  year: number | null;
  status: Status;
  liked: boolean | null;
  score: number | null;
  note: string | null;
  tags: string[];
  addedAt: string | null;
  watches: { season: number | null; episode: number | null; watchedOn: string | null }[] | null;
  unwatchedSeasons: number[] | null;
}

/** Also accepts old keys: "tmdb:movie:550" for tmdbKey, movie/tv for type. */
function normalize(raw: Record<string, unknown>): Incoming | string {
  const title = str(raw.title);
  if (!title) return "no title";

  const id = str(raw.id);
  const tmdbKey = str(raw.tmdbKey) ?? (id?.startsWith("tmdb:") ? id.slice(5) : null);

  const rawType = str(raw.type);
  const type = rawType === "movie" ? "film" : rawType === "tv" ? "show" : rawType;
  if (!ITEM_TYPES.includes(type as ItemType)) return `unknown type "${rawType}"`;

  const rawStatus = str(raw.status) ?? "watched";
  if (!STATUSES.includes(rawStatus as Status)) return `unknown status "${rawStatus}"`;

  const score = int(raw.score);

  return {
    tmdbKey,
    type: type as ItemType,
    title,
    year: int(raw.year),
    status: rawStatus as Status,
    liked: bool(raw.liked),
    score: score !== null && score >= 1 && score <= 10 ? score : null,
    note: str(raw.note),
    tags: list(raw.tags),
    // Keep the original: "recently added" sorts by it.
    addedAt: str(raw.added_at) ?? str(raw.addedAt),
    watches: Array.isArray(raw.watches)
      ? (raw.watches as Record<string, unknown>[]).map((w) => ({
          season: int(w.season),
          episode: int(w.episode),
          watchedOn: str(w.watchedOn) ?? str(w.watched_on),
        }))
      : null,
    unwatchedSeasons: Array.isArray(raw.unwatched_seasons)
      ? raw.unwatched_seasons.map(Number).filter(Number.isInteger)
      : null,
  };
}

/**
 * Writes rows into an archive. Matches on tmdbKey, then title+year, so re-running is safe.
 * No TMDB calls. About four queries per title, so keep batches small.
 */
export async function importRows(
  database: DB,
  userId: string,
  raw: unknown[],
): Promise<ImportResult> {
  const existing = await database
    .select({ id: items.id, tmdbKey: items.tmdbKey, title: items.title, year: items.year })
    .from(items)
    .where(eq(items.userId, userId));

  const byKey = new Map(existing.filter((e) => e.tmdbKey).map((e) => [e.tmdbKey, e.id]));
  const byTitle = new Map(existing.map((e) => [`${e.title.toLowerCase()}::${e.year ?? ""}`, e.id]));
  const logged = new Set(
    (
      await database
        .selectDistinct({ id: watches.itemId })
        .from(watches)
        .innerJoin(items, eq(watches.itemId, items.id))
        .where(eq(items.userId, userId))
    ).map((w) => w.id),
  );

  const skipped: { title: string; reason: string }[] = [];
  let created = 0;
  let updated = 0;
  let watchRows = 0;

  for (const entry of raw as Record<string, unknown>[]) {
    const row = normalize(entry);
    if (typeof row === "string") {
      skipped.push({ title: String(entry.title ?? "?"), reason: row });
      continue;
    }

    const found =
      (row.tmdbKey ? byKey.get(row.tmdbKey) : undefined) ??
      byTitle.get(`${row.title.toLowerCase()}::${row.year ?? ""}`);

    const values = {
      userId,
      tmdbKey: row.tmdbKey,
      type: row.type,
      title: row.title,
      year: row.year,
      status: row.status,
      liked: row.liked,
      score: row.score,
      note: row.note,
      ...(row.addedAt ? { addedAt: row.addedAt } : {}),
      updatedAt: new Date().toISOString(),
    };

    let id: number;
    if (found) {
      await database
        .update(items)
        .set(values)
        .where(and(eq(items.id, found), eq(items.userId, userId)));
      id = found;
      updated++;
    } else {
      // Two overlapping imports can both think a title is new. The unique key blocks the duplicate; this avoids a 500.
      const [inserted] = await database
        .insert(items)
        .values(values)
        .onConflictDoNothing()
        .returning({ id: items.id });

      if (inserted) {
        id = inserted.id;
        created++;
      } else {
        // Another import inserted it first; update that row.
        const [existingRow] = await database
          .select({ id: items.id })
          .from(items)
          .where(and(eq(items.userId, userId), eq(items.tmdbKey, row.tmdbKey!)));
        if (!existingRow) {
          skipped.push({ title: row.title, reason: "could not be written" });
          continue;
        }
        await database.update(items).set(values).where(eq(items.id, existingRow.id));
        id = existingRow.id;
        updated++;
      }

      if (row.tmdbKey) byKey.set(row.tmdbKey, id);
      byTitle.set(`${row.title.toLowerCase()}::${row.year ?? ""}`, id);
    }

    await database.delete(itemTags).where(eq(itemTags.itemId, id));
    for (const batch of chunked([...new Set(row.tags)], 2)) {
      // Overlapping imports both rewrite tags; ignore the duplicate instead of failing.
      await database
        .insert(itemTags)
        .values(batch.map((tag) => ({ itemId: id, tag })))
        .onConflictDoNothing();
    }

    // An explicit watch log wins. Only rebuild one when the file has progress; CSV has none.
    let episodes = row.watches;
    if (!episodes && row.type === "show" && row.unwatchedSeasons) {
      const known = row.tmdbKey
        ? await database.select().from(metaSeasons).where(eq(metaSeasons.tmdbKey, row.tmdbKey))
        : [];

      if (!known.length) {
        // Episode counts live in meta_season, which imports don't fetch.
        skipped.push({
          title: row.title,
          reason: "show progress needs metadata — refresh, then import again",
        });
      } else {
        const off = new Set(row.unwatchedSeasons);
        episodes = known
          .filter((s) => s.season > 0 && !off.has(s.season))
          .flatMap((s) =>
            Array.from({ length: s.episodes }, (_, i) => ({
              season: s.season,
              episode: i + 1,
              watchedOn: null,
            })),
          );
      }
    }

    if (episodes) {
      await database.delete(watches).where(eq(watches.itemId, id));
      for (const batch of chunked(episodes, 4)) {
        await database.insert(watches).values(batch.map((w) => ({ itemId: id, ...w })));
      }
      watchRows += episodes.length;
      if (episodes.length) logged.add(id);
      else logged.delete(id);
    } else if (row.type === "film" && row.status === "watched" && !logged.has(id)) {
      // Without a watch row, syncStatus would move a watched film back to the watchlist.
      await database.insert(watches).values({ itemId: id, season: null, episode: null });
      watchRows++;
      logged.add(id);
    }
  }

  return { created, updated, watches: watchRows, skipped };
}

/** Rows per stored chunk, keeping each D1 row well under its 2 MB limit. */
const IMPORT_SLICE = 50;
/** Rows written per tick (~4 queries each). */
const ROWS_PER_TICK = 25;
/**
 * Titles fetched from TMDB per tick, one at a time, to stay under the subrequest limit and avoid bursts.
 */
const ART_PER_TICK = 3;
/** A failing title goes to the back of the queue, up to this many tries. */
const ART_TRIES = 3;
/** How long a tick holds the job before another driver can take over. */
const LEASE_MS = 60_000;
const MAX_FAILURES = 5;
const MAX_SKIPPED = 200;

type Job = typeof importJobs.$inferSelect;
type ArtEntry = { key: string; tries: number };

export class ImportConflict extends Error {}

const sha256 = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

export const toImportJob = (job: Job): ImportJob => ({
  id: job.id,
  phase: job.phase,
  total: job.total,
  done: job.cursor,
  created: job.created,
  updated: job.updated,
  watches: job.watches,
  skipped: JSON.parse(job.skipped),
  art: { total: job.artTotal, done: job.artDone, failed: job.artFailed },
  error: job.error,
});

export const currentJob = async (database: DB, userId: string) =>
  (await database.select().from(importJobs).where(eq(importJobs.userId, userId)))[0] ?? null;

/** True while rows are being written. Fetching artwork alone doesn't lock. */
export async function importLocked(database: DB, userId: string) {
  const [row] = await database
    .select({ id: importJobs.id })
    .from(importJobs)
    .where(and(eq(importJobs.userId, userId), eq(importJobs.phase, "rows")));
  return !!row;
}

/**
 * Starts or resumes an import. The same unfinished file (by hash) continues where it stopped.
 * A different file while one runs is refused. Anything else replaces the old job.
 */
export async function startImport(database: DB, userId: string, text: string, csv: boolean) {
  const rows = parseFile(text, csv);
  if (!rows.length) throw new Error("nothing to import");
  const hash = await sha256(text);

  const old = await currentJob(database, userId);
  if (old && old.hash === hash && old.phase !== "done") {
    if (old.phase !== "failed") return old;
    const [resumed] = await database
      .update(importJobs)
      .set({
        phase: old.cursor < old.total ? "rows" : "art",
        error: null,
        failures: 0,
        leaseUntil: 0,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(importJobs.id, old.id))
      .returning();
    // A job that stopped before storing its rows can't resume.
    if (resumed.phase === "art" || (await hasChunks(database, old.id))) return resumed;
  } else if (old && (old.phase === "rows" || old.phase === "art")) {
    throw new ImportConflict("An import is already running. Let it finish first.");
  }

  if (old) await database.delete(importJobs).where(eq(importJobs.id, old.id));
  const [job] = await database
    .insert(importJobs)
    .values({ userId, hash, total: rows.length })
    .returning();

  const slices = Array.from({ length: Math.ceil(rows.length / IMPORT_SLICE) }, (_, n) =>
    database.insert(importChunks).values({
      jobId: job.id,
      n,
      data: JSON.stringify(rows.slice(n * IMPORT_SLICE, (n + 1) * IMPORT_SLICE)),
    }),
  );
  // All or nothing: a half-stored file would resume with a gap.
  await database.batch(slices as [(typeof slices)[number], ...typeof slices]);
  return job;
}

async function hasChunks(database: DB, jobId: number) {
  const [row] = await database
    .select({ n: importChunks.n })
    .from(importChunks)
    .where(eq(importChunks.jobId, jobId))
    .limit(1);
  return !!row;
}

/** Claims the job for one tick. Only one driver wins; the rest get null. */
async function claim(database: DB, jobId: number) {
  const now = Date.now();
  const [job] = await database
    .update(importJobs)
    .set({ leaseUntil: now + LEASE_MS })
    .where(
      and(
        eq(importJobs.id, jobId),
        inArray(importJobs.phase, ["rows", "art"]),
        lt(importJobs.leaseUntil, now),
      ),
    )
    .returning();
  return job ?? null;
}

async function rowsAt(database: DB, jobId: number, from: number, count: number) {
  const first = Math.floor(from / IMPORT_SLICE);
  const last = Math.floor((from + count - 1) / IMPORT_SLICE);
  const chunks = await database
    .select()
    .from(importChunks)
    .where(and(eq(importChunks.jobId, jobId), sql`${importChunks.n} between ${first} and ${last}`))
    .orderBy(asc(importChunks.n));
  const all = chunks.flatMap((c) => JSON.parse(c.data) as unknown[]);
  const offset = from - first * IMPORT_SLICE;
  return all.slice(offset, offset + count);
}

/** Keys in the file missing artwork, read once all rows are in. */
async function artQueueFor(database: DB, jobId: number): Promise<ArtEntry[]> {
  const chunks = await database
    .select({ data: importChunks.data })
    .from(importChunks)
    .where(eq(importChunks.jobId, jobId));
  const keys = new Set<string>();
  for (const chunk of chunks)
    for (const raw of JSON.parse(chunk.data) as Record<string, unknown>[]) {
      const row = normalize(raw);
      if (typeof row !== "string" && row.tmdbKey) keys.add(row.tmdbKey);
    }
  if (!keys.size) return [];

  // Titles with meta but no poster get retried too.
  const have = new Set<string>();
  for (const batch of chunked([...keys], 1)) {
    const rows = await database
      .select({ key: meta.tmdbKey })
      .from(meta)
      .where(and(inArray(meta.tmdbKey, batch), isNotNull(meta.posterPath)));
    for (const r of rows) have.add(r.key);
  }
  return [...keys].filter((k) => !have.has(k)).map((key) => ({ key, tries: 0 }));
}

async function rowsTick(database: DB, job: Job): Promise<Partial<Job>> {
  const slice = await rowsAt(database, job.id, job.cursor, ROWS_PER_TICK);
  const result = await importRows(database, job.userId, slice);
  const cursor = Math.min(job.total, job.cursor + Math.max(slice.length, 1));
  const patch: Partial<Job> = {
    cursor,
    created: job.created + result.created,
    updated: job.updated + result.updated,
    watches: job.watches + result.watches,
    skipped: JSON.stringify([...JSON.parse(job.skipped), ...result.skipped].slice(0, MAX_SKIPPED)),
  };
  if (cursor < job.total) return patch;

  // Rows done: queue the artwork and delete the stored file.
  const queue = await artQueueFor(database, job.id);
  await database.delete(importChunks).where(eq(importChunks.jobId, job.id));
  return {
    ...patch,
    phase: queue.length ? "art" : "done",
    artQueue: JSON.stringify(queue),
    artTotal: queue.length,
    artDone: 0,
    artFailed: 0,
  };
}

async function artTick(database: DB, apiKey: string, job: Job): Promise<Partial<Job>> {
  const queue = JSON.parse(job.artQueue) as ArtEntry[];
  let done = job.artDone;
  let failed = job.artFailed;

  for (const entry of queue.splice(0, ART_PER_TICK)) {
    const row = await ingestMeta(database, apiKey, entry.key).catch(() => null);
    if (row) done++;
    else if (entry.tries + 1 < ART_TRIES) queue.push({ key: entry.key, tries: entry.tries + 1 });
    else {
      done++;
      failed++;
    }
  }

  return {
    artQueue: JSON.stringify(queue),
    artDone: done,
    artFailed: failed,
    phase: queue.length ? "art" : "done",
  };
}

/**
 * One step of a job: a batch of rows or a few artwork fetches. Returns the job's current state either way.
 */
export async function tick(database: DB, apiKey: string, jobId: number): Promise<Job | null> {
  const job = await claim(database, jobId);
  if (!job) {
    const [row] = await database.select().from(importJobs).where(eq(importJobs.id, jobId));
    return row ?? null;
  }

  let patch: Partial<Job>;
  try {
    patch =
      job.phase === "rows" ? await rowsTick(database, job) : await artTick(database, apiKey, job);
    patch.failures = 0;
  } catch (cause) {
    console.error("import tick failed", cause);
    const failures = job.failures + 1;
    patch =
      failures >= MAX_FAILURES
        ? {
            failures,
            phase: "failed",
            error: "The import stopped. Choose the same file again to carry on from here.",
          }
        : { failures };
  }

  const [saved] = await database
    .update(importJobs)
    .set({ ...patch, leaseUntil: 0, updatedAt: new Date().toISOString() })
    .where(eq(importJobs.id, job.id))
    .returning();
  return saved;
}

/** Cron fallback: keeps jobs moving when no tab is open. */
export async function advanceImports(database: DB, apiKey: string, ticksPerJob = 4) {
  const jobs = await database
    .select({ id: importJobs.id })
    .from(importJobs)
    .where(
      and(
        or(eq(importJobs.phase, "rows"), eq(importJobs.phase, "art")),
        lt(importJobs.leaseUntil, Date.now()),
      ),
    )
    .limit(5);
  for (const { id } of jobs)
    for (let i = 0; i < ticksPerJob; i++) {
      const job = await tick(database, apiKey, id);
      if (!job || job.phase === "done" || job.phase === "failed") break;
    }
  return jobs.length;
}
