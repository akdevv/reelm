import {
  ITEM_TYPES,
  STATUSES,
  type ExportFile,
  type ExportItem,
  type ImportResult,
  type ItemType,
  type Status,
  parseCsv,
} from "@reelm/shared";
import { and, eq } from "drizzle-orm";
import { Hono } from "hono";

import { db, type DB } from "@/db";
import { viewer } from "@/lib/owner";
import type { App } from "@/lib/session";
import { chunked } from "@/lib/chunk";
import { toCsv } from "@/lib/csv";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";
import { itemTags, items, meta, metaGenres, metaSeasons, watches } from "@/schema";

const app = new Hono<App>();

const CSV_COLUMNS = [
  "tmdbKey",
  "type",
  "title",
  "year",
  "status",
  "liked",
  "score",
  "tags",
  "genres",
  "runtime",
  "minutes",
  "seasons",
  "episodes",
  "episodesWatched",
  "note",
  "addedAt",
];

const groupBy = <T, K>(rows: T[], key: (row: T) => K) => {
  const out = new Map<K, T[]>();
  for (const row of rows) out.set(key(row), [...(out.get(key(row)) ?? []), row]);
  return out;
};

/** One archive, in five reads rather than a join per item. */
async function loadAll(database: DB, userId: number) {
  const [rows, tags, logged, genres, seasons] = await Promise.all([
    database
      .select({ item: items, meta })
      .from(items)
      .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
      .where(eq(items.userId, userId)),
    database
      .select({ itemId: itemTags.itemId, tag: itemTags.tag })
      .from(itemTags)
      .innerJoin(items, eq(itemTags.itemId, items.id))
      .where(eq(items.userId, userId)),
    database
      .select({
        itemId: watches.itemId,
        season: watches.season,
        episode: watches.episode,
        watchedOn: watches.watchedOn,
      })
      .from(watches)
      .innerJoin(items, eq(watches.itemId, items.id))
      .where(eq(items.userId, userId)),
    database.select().from(metaGenres),
    database.select().from(metaSeasons),
  ]);

  return {
    rows,
    tagsOf: groupBy(tags, (t) => t.itemId),
    watchesOf: groupBy(logged, (w) => w.itemId),
    genresOf: groupBy(genres, (g) => g.tmdbKey),
    seasonsOf: groupBy(seasons, (s) => s.tmdbKey),
  };
}

app.get("/export", async (c) => {
  const format = c.req.query("format") ?? "json";
  if (format !== "json" && format !== "csv")
    return c.json({ error: "format must be json|csv" }, 400);

  // Your own archive only, friend or not: an export is a copy taken away, not a read.
  const { rows, tagsOf, watchesOf, genresOf, seasonsOf } = await loadAll(
    db(c.env.DB),
    viewer(c).id,
  );
  const filename = `reelm-${new Date().toISOString().slice(0, 10)}.${format}`;

  if (format === "json") {
    const body: ExportItem[] = rows.map(({ item }) => ({
      tmdbKey: item.tmdbKey,
      type: item.type,
      title: item.title,
      year: item.year,
      status: item.status,
      liked: item.liked,
      score: item.score,
      note: item.note,
      tags: (tagsOf.get(item.id) ?? []).map((t) => t.tag),
      addedAt: item.addedAt,
      watches: (watchesOf.get(item.id) ?? []).map((w) => ({
        season: w.season,
        episode: w.episode,
        watchedOn: w.watchedOn,
      })),
    }));
    const file: ExportFile = { exportedAt: new Date().toISOString(), items: body };
    return c.json(file, 200, {
      "content-disposition": `attachment; filename="${filename}"`,
    });
  }

  // CSV is a report, not a backup: per-episode history can't survive it.
  const table = rows.map(({ item, meta: m }) => {
    const logged = watchesOf.get(item.id) ?? [];
    const seen = seenBySeason(logged);
    return {
      ...item,
      tags: (tagsOf.get(item.id) ?? []).map((t) => t.tag),
      genres: item.tmdbKey ? (genresOf.get(item.tmdbKey) ?? []).map((g) => g.genre) : [],
      runtime: m?.runtime ?? null,
      seasons: m?.seasons ?? null,
      episodes: m?.episodes ?? null,
      episodesWatched: [...seen.values()].reduce((a, b) => a + b, 0),
      minutes: watchedMinutes(
        { type: item.type, status: item.status, runtime: m?.runtime ?? null },
        item.tmdbKey ? (seasonsOf.get(item.tmdbKey) ?? []) : [],
        seen,
      ),
    };
  });

  return c.body(toCsv(CSV_COLUMNS, table), 200, {
    "content-type": "text/csv; charset=utf-8",
    "content-disposition": `attachment; filename="${filename}"`,
  });
});

// ── import ──────────────────────────────────────────────────────────────────

const str = (v: unknown) => {
  const s = typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "";
  return s || null;
};

const int = (v: unknown) => {
  const s = str(v);
  // Number(null) is 0, so an absent value must short-circuit or a film's null
  // season comes back as season 0.
  if (s === null) return null;
  const n = Number(s);
  return Number.isInteger(n) ? n : null;
};

const bool = (v: unknown) => {
  if (typeof v === "boolean") return v;
  const s = str(v)?.toLowerCase();
  return s === "true" || s === "1" ? true : s === "false" || s === "0" ? false : null;
};

/** Tags arrive as an array (JSON) or pipe-joined (CSV). */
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
  /** The inverse of progress: the seasons not seen. */
  unwatchedSeasons: number[] | null;
}

/** Also accepts legacy keys: "tmdb:movie:550" for tmdbKey, movie/tv for type. */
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
    // Never regenerate: "recently added" order is these stamps.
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
 * Upserts on tmdbKey, else title+year, so re-running is safe. Makes no TMDB calls,
 * so a file carrying `unwatched_seasons` needs import, refresh, then import again.
 */
app.post("/import", async (c) => {
  const type = c.req.header("content-type") ?? "";
  let raw: unknown;

  if (type.includes("csv")) {
    raw = parseCsv(await c.req.text());
  } else {
    raw = await c.req.json().catch(() => null);
    if (raw && typeof raw === "object" && "items" in raw) raw = (raw as { items: unknown }).items;
  }
  if (!Array.isArray(raw)) return c.json({ error: "expected an array of items" }, 400);
  if (!raw.length) return c.json({ error: "nothing to import" }, 400);

  const database = db(c.env.DB);
  const userId = viewer(c).id;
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

  // ponytail: one round trip per item. Fine for hundreds; batch it for tens of thousands.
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
      // `onConflictDoNothing` rather than a bare insert: two overlapping imports both
      // read the archive before either writes, so both can believe a title is new.
      // `unique(user_id, tmdb_key)` is what stops the second one becoming a duplicate,
      // and this is what stops it becoming a 500.
      const [inserted] = await database
        .insert(items)
        .values(values)
        .onConflictDoNothing()
        .returning({ id: items.id });

      if (inserted) {
        id = inserted.id;
        created++;
      } else {
        // Somebody else inserted it in between. Their row is the one to update.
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
      // Two imports of the same file can overlap — a retry, or a client that fired
      // twice. Both delete the tags and both write them back, and the second insert
      // would otherwise fail the primary key and take the whole request down with it.
      await database
        .insert(itemTags)
        .values(batch.map((tag) => ({ itemId: id, tag })))
        .onConflictDoNothing();
    }

    // An explicit log wins. Reconstruct only when the file carried progress —
    // a CSV has none, and must never be read as "watched everything".
    let episodes = row.watches;
    if (!episodes && row.type === "show" && row.unwatchedSeasons) {
      const known = row.tmdbKey
        ? await database.select().from(metaSeasons).where(eq(metaSeasons.tmdbKey, row.tmdbKey))
        : [];

      if (!known.length) {
        // Episode counts live in meta_season, which an import doesn't fetch.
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
      // Without a row, syncStatus would demote a watched film to the watchlist.
      await database.insert(watches).values({ itemId: id, season: null, episode: null });
      watchRows++;
      logged.add(id);
    }
  }

  const result: ImportResult = { created, updated, watches: watchRows, skipped };
  return c.json(result);
});

export default app;
