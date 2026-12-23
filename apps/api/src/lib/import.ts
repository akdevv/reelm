import {
  parseCsv,
  ITEM_TYPES,
  STATUSES,
  type ImportJob,
  type ImportResult,
  type ItemType,
  type Status,
} from "@reelm/shared";
import { and, asc, eq, gt, inArray, isNotNull, isNull, lt, or, sql, type SQL } from "drizzle-orm";
import { SQLiteSyncDialect } from "drizzle-orm/sqlite-core";

import type { DB } from "@/db";
import { fetchMeta } from "@/lib/meta";
import { pause, reserve } from "@/lib/tmdb-budget";
import { importChunks, importJobs, items, meta, metaSeasons } from "@/schema";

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

/** What one title in the file becomes. Sent to SQL as JSON, so a batch is a handful of statements. */
interface Target extends Omit<Incoming, "unwatchedSeasons"> {
  /** Null when the title is new. */
  id: number | null;
  /** A watched film with no history needs one viewing, or syncStatus would demote it. */
  implied: boolean;
}

interface Entry {
  id: number | null;
  key: string | null;
  logged: boolean;
  target?: Target;
}

/** Anything that can say its SQL: a Drizzle query, or `raw`. */
interface Write {
  toSQL(): { sql: string; params: unknown[] };
}

const dialect = new SQLiteSyncDialect();
const raw = (query: SQL): Write => ({ toSQL: () => dialect.sqlToQuery(query) });

const titleKey = (row: { type: string; title: string; year: number | null }) =>
  `${row.type}::${row.title.toLowerCase()}::${row.year ?? ""}`;

/** One transaction, and one query towards D1's limit. Drizzle's own batch can't take raw SQL. */
const runAll = (database: DB, writes: Write[]) =>
  database.$client.batch(
    writes.map((write) => {
      const { sql: text, params } = write.toSQL();
      return database.$client.prepare(text).bind(...params);
    }),
  );

/**
 * Works out the writes for some rows without making them: two reads, then six statements however
 * many titles there are. Matches on tmdbKey, then type+title+year, so re-running is safe.
 */
async function planRows(database: DB, userId: string, given: unknown[]) {
  const skipped: ImportResult["skipped"] = [];
  const rows: Incoming[] = [];
  for (const entry of given) {
    const fields = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
    const row = normalize(fields);
    if (typeof row === "string") skipped.push({ title: String(fields.title ?? "?"), reason: row });
    else rows.push(row);
  }

  const existing = await database
    .select({
      id: items.id,
      key: items.tmdbKey,
      type: items.type,
      title: items.title,
      year: items.year,
      logged: sql<number>`exists (select 1 from watch where watch.item_id = item.id)`,
    })
    .from(items)
    .where(eq(items.userId, userId));

  const byKey = new Map<string, Entry>();
  const byTitle = new Map<string, Entry>();
  for (const e of existing) {
    const entry = { id: e.id, key: e.key, logged: !!e.logged };
    if (e.key) byKey.set(e.key, entry);
    byTitle.set(titleKey(e), entry);
  }

  // Old files list the seasons not watched, so the episode counts have to come from our metadata.
  const legacy = rows.filter((r) => r.type === "show" && !r.watches && r.unwatchedSeasons);
  const known = legacy.length
    ? await database
        .select()
        .from(metaSeasons)
        .where(
          sql`${metaSeasons.tmdbKey} in (select value from json_each(${JSON.stringify(legacy.map((r) => r.tmdbKey))}))`,
        )
    : [];

  let created = 0;
  let updated = 0;
  const targets: Target[] = [];

  for (const { unwatchedSeasons, ...row } of rows) {
    let episodes = row.watches;
    if (!episodes && row.type === "show" && unwatchedSeasons) {
      const seasons = known.filter((s) => s.tmdbKey === row.tmdbKey);
      if (seasons.length)
        episodes = seasons
          .filter((s) => s.season > 0 && !unwatchedSeasons.includes(s.season))
          .flatMap((s) =>
            Array.from({ length: s.episodes }, (_, i) => ({
              season: s.season,
              episode: i + 1,
              watchedOn: null,
            })),
          );
      else
        skipped.push({
          title: row.title,
          reason: "show progress needs metadata — refresh, then import again",
        });
    }

    // Two different TMDB ids are two titles, even with the same name and year.
    const sameTitle = byTitle.get(titleKey(row));
    let entry =
      (row.tmdbKey ? byKey.get(row.tmdbKey) : undefined) ??
      (sameTitle && (!sameTitle.key || !row.tmdbKey) ? sameTitle : undefined);

    if (entry) updated++;
    else {
      created++;
      entry = { id: null, key: null, logged: false };
    }
    entry.key = row.tmdbKey ?? entry.key;
    if (entry.key) byKey.set(entry.key, entry);
    byTitle.set(titleKey(row), entry);

    // The file can list a title twice; the later one wins.
    const before = entry.target;
    const target: Target = {
      ...row,
      id: entry.id,
      tmdbKey: entry.key,
      tags: [...new Set(row.tags)],
      addedAt: row.addedAt ?? before?.addedAt ?? null,
      watches: episodes ?? before?.watches ?? null,
      implied: false,
    };
    target.implied =
      target.type === "film" && target.status === "watched" && !target.watches && !entry.logged;
    if (before) Object.assign(before, target);
    else targets.push((entry.target = target));
  }

  const result: ImportResult = {
    created,
    updated,
    watches: targets.reduce((n, t) => n + (t.watches?.length ?? (t.implied ? 1 : 0)), 0),
    skipped,
  };
  return {
    result,
    keys: targets.flatMap((t) => (t.tmdbKey ? [t.tmdbKey] : [])),
    writes: targets.length ? rowWrites(userId, targets) : [],
  };
}

/** Safe to run twice: everything is an upsert, a replace, or guarded by `not exists`. */
function rowWrites(userId: string, targets: Target[]): Write[] {
  const file = sql`json_each(${JSON.stringify(targets)}) t`;
  const at = (field: string) => sql.raw(`json_extract(t.value, '$.${field}')`);
  const now = new Date().toISOString();
  // New titles have no id until the insert runs, so find them again by key or title.
  const itemId = sql`coalesce(
    ${at("id")},
    (select id from item where user_id = ${userId} and tmdb_key = ${at("tmdbKey")}),
    (select max(id) from item where user_id = ${userId} and tmdb_key is null
      and type = ${at("type")} and title = ${at("title")} and year is ${at("year")})
  )`;
  const hasWatches = sql`json_type(t.value, '$.watches') = 'array'`;

  return [
    raw(sql`
      update item set
        tmdb_key = ${at("tmdbKey")}, type = ${at("type")}, title = ${at("title")},
        year = ${at("year")}, status = ${at("status")}, liked = ${at("liked")},
        score = ${at("score")}, note = ${at("note")},
        added_at = coalesce(${at("addedAt")}, added_at), updated_at = ${now}
      from ${file}
      where item.id = ${at("id")} and item.user_id = ${userId}`),
    // The unique key catches a title another request added since we looked.
    raw(sql`
      insert into item
        (user_id, tmdb_key, type, title, year, status, liked, score, note, added_at, updated_at)
      select ${userId}, ${at("tmdbKey")}, ${at("type")}, ${at("title")}, ${at("year")},
        ${at("status")}, ${at("liked")}, ${at("score")}, ${at("note")},
        coalesce(${at("addedAt")}, ${now}), ${now}
      from ${file} where ${at("id")} is null
      on conflict (user_id, tmdb_key) do update set
        type = excluded.type, title = excluded.title, year = excluded.year,
        status = excluded.status, liked = excluded.liked, score = excluded.score,
        note = excluded.note, updated_at = excluded.updated_at`),
    raw(sql`delete from item_tag where item_id in (select ${itemId} from ${file})`),
    raw(sql`
      insert or ignore into item_tag (item_id, tag)
      select ${itemId}, tag.value from ${file}, json_each(t.value, '$.tags') tag`),
    // An explicit watch log replaces the old one. CSV has none, so history is left alone.
    raw(
      sql`delete from watch where item_id in (select ${itemId} from ${file} where ${hasWatches})`,
    ),
    raw(sql`
      insert into watch (item_id, season, episode, watched_on)
      select ${itemId}, json_extract(w.value, '$.season'), json_extract(w.value, '$.episode'),
        json_extract(w.value, '$.watchedOn')
      from ${file}, json_each(t.value, '$.watches') w where ${hasWatches}`),
    raw(sql`
      insert into watch (item_id)
      select id from (select ${itemId} as id from ${file} where ${at("implied")}) film
      where not exists (select 1 from watch where watch.item_id = film.id)`),
  ];
}

/** Writes rows into an archive right away. No TMDB calls. */
export async function importRows(
  database: DB,
  userId: string,
  given: unknown[],
): Promise<ImportResult> {
  const total: ImportResult = { created: 0, updated: 0, watches: 0, skipped: [] };
  for (let i = 0; i < given.length; i += IMPORT_SLICE) {
    const { result, writes } = await planRows(database, userId, given.slice(i, i + IMPORT_SLICE));
    if (writes.length) await runAll(database, writes);
    total.created += result.created;
    total.updated += result.updated;
    total.watches += result.watches;
    total.skipped.push(...result.skipped);
  }
  return total;
}

/** Rows per stored chunk and per tick, keeping each D1 value well under its 2 MB limit. */
const IMPORT_SLICE = 50;
/** Titles fetched from TMDB per tick, all at once. Small, so a tick stays short. */
const ART_PER_TICK = 6;
/** A failing title goes to the back of the queue, up to this many tries. */
const ART_TRIES = 3;
/** How long a tick holds the job before another driver can take over. */
const LEASE_MS = 60_000;
const MAX_FAILURES = 5;
const MAX_SKIPPED = 200;
/** How long a stopped import can be resumed before its file is deleted. */
const KEEP_MS = 15 * 60_000;
const MAX_FILE_CHARS = 10_000_000;

type Job = typeof importJobs.$inferSelect;
type ArtEntry = { key: string; tries: number };

const ACTIVE: Job["phase"][] = ["rows", "art"];
export const isActive = (job: Pick<Job, "phase"> | null) => !!job && ACTIVE.includes(job.phase);

export class ImportConflict extends Error {}
export class ImportTooBig extends Error {}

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
  expiresAt: job.expiresAt,
});

/** The account's import, unless it stopped too long ago to resume. */
export const currentJob = async (database: DB, userId: string) =>
  (
    await database
      .select()
      .from(importJobs)
      .where(
        and(
          eq(importJobs.userId, userId),
          or(isNull(importJobs.expiresAt), gt(importJobs.expiresAt, Date.now())),
        ),
      )
  )[0] ?? null;

/** True while rows are being written. Fetching artwork alone doesn't lock. */
export async function importLocked(database: DB, userId: string) {
  const [row] = await database
    .select({ id: importJobs.id })
    .from(importJobs)
    .where(and(eq(importJobs.userId, userId), eq(importJobs.phase, "rows")));
  return !!row;
}

/** Stops a running import. Titles already written stay; the rest waits `KEEP_MS` for a resume. */
export async function cancelImport(database: DB, userId: string) {
  await database
    .update(importJobs)
    .set({ phase: "cancelled", leaseUntil: 0, expiresAt: Date.now() + KEEP_MS })
    .where(and(eq(importJobs.userId, userId), inArray(importJobs.phase, ACTIVE)));
  return currentJob(database, userId);
}

/** Carries a stopped import on from where it was. */
export async function resumeImport(database: DB, userId: string) {
  const job = await currentJob(database, userId);
  if (!job || (job.phase !== "failed" && job.phase !== "cancelled")) return job;
  const [resumed] = await database
    .update(importJobs)
    .set({
      phase: job.cursor < job.total ? "rows" : "art",
      error: null,
      failures: 0,
      leaseUntil: 0,
      expiresAt: null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(importJobs.id, job.id))
    .returning();
  return resumed ?? null;
}

/**
 * Starts or resumes an import. The same unfinished file (by hash) continues where it stopped.
 * An edited file starts over, which is safe: titles already in are matched, not added again, and
 * artwork already fetched isn't fetched twice. A different file while one runs is refused.
 */
export async function startImport(database: DB, userId: string, text: string, csv: boolean) {
  if (text.length > MAX_FILE_CHARS) throw new ImportTooBig();
  const rows = parseFile(text, csv);
  if (!rows.length) throw new Error("nothing to import");
  const hash = await sha256(text);

  const old = await currentJob(database, userId);
  if (old && old.hash === hash && old.phase !== "done") {
    const same = isActive(old) ? old : await resumeImport(database, userId);
    if (same) return same;
  } else if (isActive(old))
    throw new ImportConflict("An import is already running. Let it finish, or cancel it first.");

  const jobId = sql`(select id from import_job where user_id = ${userId})`;
  const slices = Array.from({ length: Math.ceil(rows.length / IMPORT_SLICE) }, (_, n) =>
    database.insert(importChunks).values({
      jobId,
      n,
      data: JSON.stringify(rows.slice(n * IMPORT_SLICE, (n + 1) * IMPORT_SLICE)),
    }),
  );
  // All or nothing: a half-stored file would import with a gap.
  await runAll(database, [
    database.delete(importJobs).where(eq(importJobs.userId, userId)),
    database.insert(importJobs).values({ userId, hash, total: rows.length }),
    ...slices,
  ]);
  return (await currentJob(database, userId))!;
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
        inArray(importJobs.phase, ACTIVE),
        lt(importJobs.leaseUntil, now),
      ),
    )
    .returning();
  return job ?? null;
}

/** The next slice of the file, as writes to make along with moving the cursor. */
async function nextRows(database: DB, job: Job) {
  const [chunk] = await database
    .select({ data: importChunks.data })
    .from(importChunks)
    .where(
      and(
        eq(importChunks.jobId, job.id),
        eq(importChunks.n, Math.floor(job.cursor / IMPORT_SLICE)),
      ),
    );
  if (!chunk) throw new Error(`import ${job.id} has no rows at ${job.cursor}`);
  const slice = (JSON.parse(chunk.data) as unknown[]).slice(job.cursor % IMPORT_SLICE);
  const { result, keys, writes } = await planRows(database, job.userId, slice);

  // Titles anyone has fetched before need nothing from TMDB. One without a poster is tried again.
  const have = keys.length
    ? await database
        .select({ key: meta.tmdbKey })
        .from(meta)
        .where(
          and(
            isNotNull(meta.posterPath),
            sql`${meta.tmdbKey} in (select value from json_each(${JSON.stringify(keys)}))`,
          ),
        )
    : [];
  const found = new Set(have.map((h) => h.key));

  return {
    result,
    writes,
    cursor: job.cursor + slice.length,
    missing: keys.filter((key) => !found.has(key)),
  };
}

/** Fetches artwork for a few titles together and stores it in one write. */
async function fetchArt(database: DB, apiKey: string, queue: ArtEntry[]) {
  const none = { queue, done: 0, failed: 0 };
  const batch = queue.slice(0, ART_PER_TICK);
  if (!batch.length || !(await reserve(database, batch.length))) return none;

  let limited: number | null = null;
  const onLimited = (waitMs: number) => {
    limited = Math.max(limited ?? 0, waitMs);
  };
  const fetched = await Promise.all(
    batch.map((entry) =>
      // No retry here: a title that fails goes to the back of the queue instead.
      fetchMeta(database, apiKey, entry.key, { retry: false, onLimited }).catch(() => null),
    ),
  );
  if (limited !== null) await pause(database, limited);

  const found = fetched.filter((f) => f !== null);
  const saved = new Set<string>();
  if (found.length)
    try {
      await runAll(
        database,
        found.flatMap((f) => [...f.writes]),
      );
      for (const f of found) saved.add(f.row.tmdbKey);
    } catch (cause) {
      // One bad title shouldn't sink the others.
      console.error("artwork batch failed, saving one at a time", cause);
      for (const f of found)
        await database.batch(f.writes).then(
          () => saved.add(f.row.tmdbKey),
          () => {},
        );
    }

  const rest = queue.slice(batch.length);
  let done = 0;
  let failed = 0;
  for (const entry of batch) {
    // Being told to slow down isn't the title's fault, so it doesn't use up a try.
    const tries = entry.tries + (limited === null ? 1 : 0);
    if (saved.has(entry.key)) done++;
    else if (tries < ART_TRIES) rest.push({ key: entry.key, tries });
    else {
      done++;
      failed++;
    }
  }
  return { queue: rest, done, failed };
}

/**
 * One step of a job: a slice of rows and a few artwork fetches, side by side.
 * Rows and progress are saved in one transaction, so a step that dies part-way leaves nothing
 * behind and simply runs again. Returns the job's current state either way.
 */
export async function tick(database: DB, apiKey: string, jobId: number): Promise<Job | null> {
  const job = await claim(database, jobId);
  if (!job) {
    const [row] = await database.select().from(importJobs).where(eq(importJobs.id, jobId));
    return row ?? null;
  }

  // A cancel can land while this step runs; it wins over whatever phase we'd set.
  const phase = (next: Job["phase"]) =>
    sql`case when ${importJobs.phase} in ('rows', 'art') then ${next} else ${importJobs.phase} end`;
  const save = (patch: Record<string, unknown>) =>
    database
      .update(importJobs)
      .set({ leaseUntil: 0, updatedAt: new Date().toISOString(), ...patch })
      .where(eq(importJobs.id, job.id));

  try {
    const [rows, art] = await Promise.all([
      job.phase === "rows" ? nextRows(database, job) : null,
      fetchArt(database, apiKey, JSON.parse(job.artQueue) as ArtEntry[]),
    ]);

    const queued = new Set(art.queue.map((entry) => entry.key));
    const added = (rows?.missing ?? []).filter((key) => !queued.has(key));
    const queue = [...art.queue, ...added.map((key) => ({ key, tries: 0 }))];
    const cursor = rows?.cursor ?? job.cursor;
    const writing = cursor < job.total;

    await runAll(database, [
      ...(rows?.writes ?? []),
      // The file isn't needed once its last row is in.
      ...(rows && !writing
        ? [database.delete(importChunks).where(eq(importChunks.jobId, job.id))]
        : []),
      save({
        cursor,
        phase: phase(writing ? "rows" : queue.length ? "art" : "done"),
        failures: 0,
        artQueue: JSON.stringify(queue),
        artTotal: job.artTotal + added.length,
        artDone: job.artDone + art.done,
        artFailed: job.artFailed + art.failed,
        ...(rows && {
          created: job.created + rows.result.created,
          updated: job.updated + rows.result.updated,
          watches: job.watches + rows.result.watches,
          skipped: JSON.stringify(
            [...JSON.parse(job.skipped), ...rows.result.skipped].slice(0, MAX_SKIPPED),
          ),
        }),
      }),
    ]);
  } catch (cause) {
    console.error("import tick failed", cause);
    const failures = job.failures + 1;
    await save(
      failures >= MAX_FAILURES
        ? {
            failures,
            phase: phase("failed"),
            error: "The import stopped before it finished.",
            expiresAt: Date.now() + KEEP_MS,
          }
        : // Wait 2, 4, 8, then 16 seconds, so a short outage doesn't use up every try.
          { failures, leaseUntil: Date.now() + 1000 * 2 ** failures },
    );
  }

  const [after] = await database.select().from(importJobs).where(eq(importJobs.id, job.id));
  return after ?? null;
}

/**
 * The free plan gives one invocation 50 queries and 50 fetches. A step with rows uses about 10
 * queries; one with only artwork about 5, and 6 fetches.
 */
const CRON_BUDGET = 42;
const ROWS_COST = 10;
const ART_COST = 7;

/** Cron: keeps jobs moving when no tab is open, taking turns, and deletes expired ones. */
export async function advanceImports(database: DB, apiKey: string) {
  await database.delete(importJobs).where(lt(importJobs.expiresAt, Date.now()));
  let jobs = await database
    .select({ id: importJobs.id, phase: importJobs.phase })
    .from(importJobs)
    .where(and(inArray(importJobs.phase, ACTIVE), lt(importJobs.leaseUntil, Date.now())))
    .orderBy(asc(importJobs.updatedAt))
    .limit(5);

  let left = CRON_BUDGET;
  while (jobs.length) {
    const again: typeof jobs = [];
    for (const { id, phase } of jobs) {
      left -= phase === "rows" ? ROWS_COST : ART_COST;
      if (left < 0) return;
      const job = await tick(database, apiKey, id);
      // A step that failed is waiting its turn out; leave it for the next minute.
      if (job && isActive(job) && !job.failures) again.push(job);
    }
    jobs = again;
  }
}
