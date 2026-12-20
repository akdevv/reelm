import { and, asc, count, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import {
  ITEM_TYPES,
  LIKED_FILTERS,
  SORTS,
  STATUSES,
  type ItemDetail,
  type ItemInput,
  type ItemRow,
  type ItemType,
  type LikedFilter,
  type Page,
  type Sort,
  type Status,
  type WatchingRow,
  type WatchingState,
} from "@reelm/shared";

import { db } from "@/db";
import { ownerId, viewer } from "@/lib/owner";
import type { App } from "@/lib/session";
import { readDay, setFilmDay } from "@/lib/dates";
import { ingestMeta } from "@/lib/meta";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";
import { itemTags, items, meta, metaGenres, metaKeywords, metaSeasons, watches } from "@/schema";
import { TYPE, parseKey } from "@/lib/tmdb";

const app = new Hono<App>();

const DEFAULT_LIMIT = 24;
const WATCHING_LIMIT = 8;

/** A show with nothing logged for a month counts as paused. */
const PAUSED_AFTER_MS = 30 * 86_400_000;
/** Search results come one page (20) at a time. */
const HAVE_MAX = 60;
const MAX_LIMIT = 100;

const isStatus = (v: unknown): v is Status => STATUSES.includes(v as Status);
const isType = (v: unknown): v is ItemType => ITEM_TYPES.includes(v as ItemType);
const isSort = (v: unknown): v is Sort => SORTS.includes(v as Sort);
const isLiked = (v: unknown): v is LikedFilter => LIKED_FILTERS.includes(v as LikedFilter);
const isScore = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 10;

const NOTE_MAX = 2000;

/** Undefined to leave alone, null to clear, the trimmed text, or false when invalid. */
function readNote(v: unknown): string | null | undefined | false {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "string" || v.length > NOTE_MAX) return false;
  return v.trim() || null;
}

const yearOf = (releaseDate: string | null) =>
  releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;

/** Every sort ends on id, so equal values can't reshuffle between pages. */
const ORDER = {
  added: [desc(items.addedAt), desc(items.id)],
  score: [desc(items.score), desc(items.id)],
  year: [desc(items.year), desc(items.id)],
  title: [sql`${items.title} collate nocase`, asc(items.id)],
} satisfies Record<Sort, unknown[]>;

/** Escape LIKE wildcards so "50%" matches literally. */
const like = (column: typeof items.title | typeof items.note, q: string) =>
  sql`${column} like ${`%${q.replace(/[\\%_]/g, "\\$&")}%`} escape '\\'`;

/**
 * Search matches titles, and on your own archive your notes too. Friends' notes aren't searched.
 */
const textLike = (q: string, own: boolean) =>
  own ? or(like(items.title, q), like(items.note, q)) : like(items.title, q);

/** Notes are private: friends see the rest of the item, but not the note. */
const forViewer = <T extends { note: string | null }>(item: T, own: boolean): T =>
  own ? item : { ...item, note: null };

app.get("/", async (c) => {
  const { status, type, liked, tag, genre, q, sort = "added" } = c.req.query();
  const page = Number(c.req.query("page") ?? 1);
  const limit = Number(c.req.query("limit") ?? DEFAULT_LIMIT);

  if (!Number.isInteger(page) || page < 1) return c.json({ error: "bad page" }, 400);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)
    return c.json({ error: `limit must be 1-${MAX_LIMIT}` }, 400);
  if (status !== undefined && !isStatus(status)) return c.json({ error: "invalid status" }, 400);
  if (type !== undefined && !isType(type)) return c.json({ error: "invalid type" }, 400);
  if (liked !== undefined && !isLiked(liked)) return c.json({ error: "invalid liked" }, 400);
  if (!isSort(sort)) return c.json({ error: "invalid sort" }, 400);

  const database = db(c.env.DB);

  const where = and(
    eq(items.userId, ownerId(c)),
    status ? eq(items.status, status) : undefined,
    type ? eq(items.type, type) : undefined,
    liked === "none" ? isNull(items.liked) : liked ? eq(items.liked, liked === "true") : undefined,
    q?.trim() ? textLike(q.trim(), ownerId(c) === viewer(c).id) : undefined,
    tag
      ? inArray(
          items.id,
          database.select({ id: itemTags.itemId }).from(itemTags).where(eq(itemTags.tag, tag)),
        )
      : undefined,
    // Genres live on the TMDB half, so manual items never match.
    genre
      ? inArray(
          items.tmdbKey,
          database
            .select({ key: metaGenres.tmdbKey })
            .from(metaGenres)
            .where(eq(metaGenres.genre, genre)),
        )
      : undefined,
  );

  const [rows, [{ total }]] = await Promise.all([
    database
      .select({
        item: items,
        posterPath: meta.posterPath,
        runtime: meta.runtime,
        seasons: meta.seasons,
        episodes: meta.episodes,
      })
      .from(items)
      .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
      .where(where)
      .orderBy(...ORDER[sort])
      .limit(limit)
      .offset((page - 1) * limit),
    database.select({ total: count() }).from(items).where(where),
  ]);

  // Not group_concat: SQLite can't set its separator, so a tag containing a
  // comma would split in two.
  const ids = rows.map((r) => r.item.id);
  const tagged = ids.length
    ? await database.select().from(itemTags).where(inArray(itemTags.itemId, ids))
    : [];
  const tagsOf = new Map<number, string[]>();
  for (const { itemId, tag } of tagged) tagsOf.set(itemId, [...(tagsOf.get(itemId) ?? []), tag]);

  const body: Page<ItemRow> = {
    items: rows.map(({ item, ...m }) => ({
      ...forViewer(item, ownerId(c) === viewer(c).id),
      ...m,
      tags: tagsOf.get(item.id) ?? [],
    })),
    page,
    limit,
    total,
    hasMore: page * limit < total,
  };
  return c.json(body);
});

/** Tags for the filter dropdown. Genres come from GET /api/meta/genres. */
app.get("/tags", async (c) =>
  c.json(
    await db(c.env.DB)
      .select({ itemId: itemTags.itemId, tag: itemTags.tag })
      .from(itemTags)
      .innerJoin(items, eq(itemTags.itemId, items.id))
      .where(eq(items.userId, ownerId(c))),
  ),
);

/**
 * Which of these titles you already have, as `tmdbKey -> item id`. The add dialog asks about one page of search results.
 * Declared above `/:id` so "have" isn't read as an id.
 */
app.get("/have", async (c) => {
  const keys = [
    ...new Set(
      (c.req.query("keys") ?? "")
        .split(",")
        .map((key) => key.trim())
        .filter(Boolean),
    ),
  ];
  if (!keys.length) return c.json({});
  if (keys.length > HAVE_MAX) return c.json({ error: `at most ${HAVE_MAX} keys` }, 400);

  const rows = await db(c.env.DB)
    .select({ id: items.id, tmdbKey: items.tmdbKey })
    .from(items)
    .where(and(eq(items.userId, viewer(c).id), inArray(items.tmdbKey, keys)));

  return c.json(Object.fromEntries(rows.map((row) => [row.tmdbKey!, row.id])));
});

/**
 * Shows you're part-way through, with the next unwatched episode.
 * Worked out here because it needs the watch log and season lengths too.
 * Declared above `/:id` so "watching" isn't read as an id.
 */
app.get("/watching", async (c) => {
  const limit = Number(c.req.query("limit") ?? WATCHING_LIMIT);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT)
    return c.json({ error: `limit must be 1-${MAX_LIMIT}` }, 400);

  const database = db(c.env.DB);
  const rows = await database
    .select({
      item: items,
      posterPath: meta.posterPath,
      runtime: meta.runtime,
      seasons: meta.seasons,
      episodes: meta.episodes,
      airing: {
        lastSeason: meta.lastAiredSeason,
        lastEpisode: meta.lastAiredEpisode,
        nextDate: meta.nextAirDate,
        nextSeason: meta.nextAirSeason,
        nextEpisode: meta.nextAirEpisode,
      },
    })
    .from(items)
    .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
    .where(and(eq(items.userId, ownerId(c)), eq(items.status, "watching")))
    // Most recently updated first: logging an episode moves a show up.
    .orderBy(desc(items.updatedAt), desc(items.id))
    .limit(limit);
  if (!rows.length) return c.json([] as WatchingRow[]);

  const ids = rows.map((row) => row.item.id);
  const keys = rows.map((row) => row.item.tmdbKey).filter((key) => key !== null);

  const [logged, seasonRows, tagged] = await Promise.all([
    database.select().from(watches).where(inArray(watches.itemId, ids)),
    keys.length
      ? database.select().from(metaSeasons).where(inArray(metaSeasons.tmdbKey, keys))
      : [],
    database.select().from(itemTags).where(inArray(itemTags.itemId, ids)),
  ]);

  const tagsOf = new Map<number, string[]>();
  for (const { itemId, tag } of tagged) tagsOf.set(itemId, [...(tagsOf.get(itemId) ?? []), tag]);

  const own = ownerId(c) === viewer(c).id;
  const body: WatchingRow[] = rows.map(({ item, airing, ...m }) => {
    const mine = logged.filter((row) => row.itemId === item.id);

    // Season 0 is specials: trackable, never part of "how far in are you".
    const seasons = seasonRows
      .filter((row) => row.tmdbKey === item.tmdbKey && row.season > 0)
      .sort((a, b) => a.season - b.season);

    const seen = new Map<number, Set<number>>();
    for (const row of mine) {
      if (row.season === null || row.episode === null) continue;
      const episodes = seen.get(row.season) ?? new Set<number>();
      episodes.add(row.episode);
      seen.set(row.season, episodes);
    }

    // TMDB counts announced episodes before they air. Only episodes up to the last aired one are watchable.
    // Without that date, every listed episode counts as aired.
    const aired = (season: number, episode: number) =>
      airing?.lastSeason == null ||
      season < airing.lastSeason ||
      (season === airing.lastSeason && episode <= (airing.lastEpisode ?? Infinity));

    let watched = 0;
    let available = 0;
    let next: WatchingRow["next"] = null;
    for (const season of seasons) {
      const episodes = seen.get(season.season) ?? new Set<number>();
      for (let episode = 1; episode <= season.episodes; episode++) {
        if (episodes.has(episode)) watched++;
        else {
          if (!next) next = { season: season.season, episode };
          if (aired(season.season, episode)) available++;
        }
      }
    }

    const stamps = mine.map((row) => row.watchedOn ?? row.createdAt).sort();
    const lastAt = stamps.at(-1) ?? null;
    const touched = Date.parse(lastAt ?? item.updatedAt);

    const state: WatchingState =
      item.type === "show" && available === 0
        ? "waiting"
        : Date.now() - touched > PAUSED_AFTER_MS
          ? "paused"
          : "ready";

    return {
      ...forViewer(item, own),
      ...m,
      tags: tagsOf.get(item.id) ?? [],
      watched: item.type === "show" ? watched : 0,
      total: item.type === "show" ? seasons.reduce((sum, s) => sum + s.episodes, 0) : 0,
      next: item.type === "show" ? next : null,
      lastAt,
      state,
      available: item.type === "show" ? available : 0,
      nextAir:
        airing?.nextSeason != null && airing.nextEpisode != null
          ? { date: airing.nextDate, season: airing.nextSeason, episode: airing.nextEpisode }
          : null,
    };
  });

  return c.json(body);
});

app.get("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const database = db(c.env.DB);
  const [row] = await database
    .select({ item: items, meta })
    .from(items)
    .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
    .where(and(eq(items.id, id), eq(items.userId, ownerId(c))));
  if (!row) return c.json({ error: "not found" }, 404);

  const key = row.item.tmdbKey;
  const [tags, logged, genres, keywords, seasons] = await Promise.all([
    database.select().from(itemTags).where(eq(itemTags.itemId, id)),
    database.select().from(watches).where(eq(watches.itemId, id)),
    key ? database.select().from(metaGenres).where(eq(metaGenres.tmdbKey, key)) : [],
    key ? database.select().from(metaKeywords).where(eq(metaKeywords.tmdbKey, key)) : [],
    key ? database.select().from(metaSeasons).where(eq(metaSeasons.tmdbKey, key)) : [],
  ]);

  const body: ItemDetail = {
    ...forViewer(row.item, ownerId(c) === viewer(c).id),
    meta: row.meta,
    tags: tags.map((t) => t.tag),
    genres: genres.map((g) => g.genre),
    keywords: keywords.map((k) => k.keyword),
    seasons: seasons.sort((a, b) => a.season - b.season),
    watches: logged,
    minutes: watchedMinutes(
      { type: row.item.type, status: row.item.status, runtime: row.meta?.runtime ?? null },
      seasons,
      seenBySeason(logged),
    ),
  };
  return c.json(body);
});

app.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") return c.json({ error: "invalid body" }, 400);

  const { tmdbKey, status, score, liked, tags } = body as ItemInput;
  const note = readNote((body as ItemInput).note);
  const watchedOn = readDay((body as ItemInput).watchedOn);

  if (status !== undefined && !isStatus(status)) return c.json({ error: "invalid status" }, 400);
  if (score !== undefined && score !== null && !isScore(score))
    return c.json({ error: "score must be 1-10" }, 400);
  if (tags !== undefined && !Array.isArray(tags))
    return c.json({ error: "tags must be array" }, 400);
  if (note === false) return c.json({ error: `note must be text under ${NOTE_MAX}` }, 400);
  if (watchedOn === false) return c.json({ error: "watchedOn must be a past YYYY-MM-DD" }, 400);

  const database = db(c.env.DB);

  let type = body.type;
  let title = body.title;
  let year = body.year ?? null;

  if (tmdbKey) {
    const parsed = parseKey(tmdbKey);
    if (!parsed) return c.json({ error: "invalid tmdbKey" }, 400);

    // Adding a title you already have returns your existing row.
    const [existing] = await database
      .select()
      .from(items)
      .where(and(eq(items.tmdbKey, tmdbKey), eq(items.userId, viewer(c).id)));
    if (existing) return c.json(existing);

    const row = await ingestMeta(database, c.env.TMDB_API_KEY, tmdbKey);
    if (!row) return c.json({ error: "tmdb unavailable" }, 502);

    type ??= TYPE[parsed[0]];
    // The title is copied from TMDB once and never auto-updated.
    title ??= row.title;
    year ??= yearOf(row.releaseDate);
  }

  if (!isType(type)) return c.json({ error: "invalid type" }, 400);
  if (typeof title !== "string" || !title.trim()) return c.json({ error: "title required" }, 400);

  const [item] = await database
    .insert(items)
    .values({
      userId: viewer(c).id,
      tmdbKey: tmdbKey ?? null,
      type,
      title: title.trim(),
      year,
      ...(status ? { status } : {}),
      liked: liked ?? null,
      score: score ?? null,
      note: note ?? null,
    })
    .returning();

  const clean = (tags ?? []).map((t: unknown) => String(t).trim()).filter(Boolean);
  if (clean.length) {
    await database
      .insert(itemTags)
      .values([...new Set<string>(clean)].map((tag) => ({ itemId: item.id, tag })));
  }

  // Only films take a date here; shows are dated per episode in /api/watch.
  if (watchedOn && item.type === "film") await setFilmDay(database, item.id, watchedOn);

  return c.json(item, 201);
});

app.patch("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") return c.json({ error: "invalid body" }, 400);

  const { status, score, liked, title, year, tags } = body as ItemInput;
  const note = readNote((body as ItemInput).note);
  const watchedOn = readDay((body as ItemInput).watchedOn);

  if (status !== undefined && !isStatus(status)) return c.json({ error: "invalid status" }, 400);
  if (score !== undefined && score !== null && !isScore(score))
    return c.json({ error: "score must be 1-10" }, 400);
  if (note === false) return c.json({ error: `note must be text under ${NOTE_MAX}` }, 400);
  if (watchedOn === false) return c.json({ error: "watchedOn must be a past YYYY-MM-DD" }, 400);

  const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (status !== undefined) patch.status = status;
  if (score !== undefined) patch.score = score;
  if (liked !== undefined) patch.liked = liked;
  if (note !== undefined) patch.note = note;
  if (year !== undefined) patch.year = year;
  if (typeof title === "string" && title.trim()) patch.title = title.trim();

  const database = db(c.env.DB);
  const [item] = await database
    .update(items)
    .set(patch)
    .where(and(eq(items.id, id), eq(items.userId, viewer(c).id)))
    .returning();
  if (!item) return c.json({ error: "not found" }, 404);

  if (Array.isArray(tags)) {
    const clean = [...new Set<string>(tags.map((t) => String(t).trim()).filter(Boolean))];
    await database.delete(itemTags).where(eq(itemTags.itemId, id));
    if (clean.length)
      await database
        .insert(itemTags)
        .values(clean.map((tag) => ({ itemId: id, tag })))
        .onConflictDoNothing();
  }

  if (watchedOn !== undefined && item.type === "film") await setFilmDay(database, id, watchedOn);

  return c.json(item);
});

/** Cascades to tags and watch history. */
app.delete("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const [item] = await db(c.env.DB)
    .delete(items)
    .where(and(eq(items.id, id), eq(items.userId, viewer(c).id)))
    .returning();
  return item ? c.json({ deleted: item.id }) : c.json({ error: "not found" }, 404);
});

export default app;
