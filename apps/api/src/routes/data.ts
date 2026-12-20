import type { ExportFile, ExportItem, ImportResult } from "@reelm/shared";
import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { db, type DB } from "@/db";
import { viewer } from "@/lib/owner";
import type { App } from "@/lib/session";
import { toCsv } from "@/lib/csv";
import { importRows, parseFile } from "@/lib/import";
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

/** The whole archive in five reads, not one join per item. */
async function loadAll(database: DB, userId: string) {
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

  // Always your own archive: exports never read a friend's.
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

  // CSV is a summary, not a backup: it drops per-episode history.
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

/** Imports one batch right away. The web app uses /api/imports now; this stays for scripts. */
app.post("/import", async (c) => {
  const csv = (c.req.header("content-type") ?? "").includes("csv");
  let raw: unknown[];
  try {
    raw = parseFile(await c.req.text(), csv);
  } catch {
    return c.json({ error: "expected an array of items" }, 400);
  }
  if (!raw.length) return c.json({ error: "nothing to import" }, 400);

  const result: ImportResult = await importRows(db(c.env.DB), viewer(c).id, raw);
  return c.json(result);
});

export default app;
