import { and, asc, count, desc, eq, inArray, isNull, sql } from "drizzle-orm";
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
} from "@reelm/shared";

import { db } from "@/db";
import { ownerId, viewer } from "@/lib/owner";
import type { App } from "@/lib/session";
import { ingestMeta } from "@/lib/meta";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";
import { itemTags, items, meta, metaGenres, metaKeywords, metaSeasons, watches } from "@/schema";
import { TYPE, parseKey } from "@/lib/tmdb";

const app = new Hono<App>();

const DEFAULT_LIMIT = 24;
const MAX_LIMIT = 100;

const isStatus = (v: unknown): v is Status => STATUSES.includes(v as Status);
const isType = (v: unknown): v is ItemType => ITEM_TYPES.includes(v as ItemType);
const isSort = (v: unknown): v is Sort => SORTS.includes(v as Sort);
const isLiked = (v: unknown): v is LikedFilter => LIKED_FILTERS.includes(v as LikedFilter);
const isScore = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 10;

const yearOf = (releaseDate: string | null) =>
  releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;

/** Every sort ends on id so equal scores can't reshuffle between pages and drop a row. */
const ORDER = {
  added: [desc(items.addedAt), desc(items.id)],
  score: [desc(items.score), desc(items.id)],
  year: [desc(items.year), desc(items.id)],
  title: [sql`${items.title} collate nocase`, asc(items.id)],
} satisfies Record<Sort, unknown[]>;

/** `%` and `_` are LIKE wildcards — a title search for "50%" means the literal. */
const titleLike = (q: string) =>
  sql`${items.title} like ${`%${q.replace(/[\\%_]/g, "\\$&")}%`} escape '\\'`;

/** The homepage grid. */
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
    q?.trim() ? titleLike(q.trim()) : undefined,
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
    items: rows.map(({ item, ...m }) => ({ ...item, ...m, tags: tagsOf.get(item.id) ?? [] })),
    page,
    limit,
    total,
    hasMore: page * limit < total,
  };
  return c.json(body);
});

/** Filter vocabulary for the tag dropdown. Genres come from GET /api/meta/genres. */
app.get("/tags", async (c) =>
  c.json(
    await db(c.env.DB)
      .select({ itemId: itemTags.itemId, tag: itemTags.tag })
      .from(itemTags)
      .innerJoin(items, eq(itemTags.itemId, items.id))
      .where(eq(items.userId, ownerId(c))),
  ),
);

/** The detail view. */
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
    ...row.item,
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

  const { tmdbKey, status, score, liked, note, tags } = body as ItemInput;

  if (status !== undefined && !isStatus(status)) return c.json({ error: "invalid status" }, 400);
  if (score !== undefined && score !== null && !isScore(score))
    return c.json({ error: "score must be 1-10" }, 400);
  if (tags !== undefined && !Array.isArray(tags))
    return c.json({ error: "tags must be array" }, 400);

  const database = db(c.env.DB);

  let type = body.type;
  let title = body.title;
  let year = body.year ?? null;

  if (tmdbKey) {
    const parsed = parseKey(tmdbKey);
    if (!parsed) return c.json({ error: "invalid tmdbKey" }, 400);

    // Duplicate add returns the existing row, never a second one — yours, never the
    // copy in someone else's archive.
    const [existing] = await database
      .select()
      .from(items)
      .where(and(eq(items.tmdbKey, tmdbKey), eq(items.userId, viewer(c).id)));
    if (existing) return c.json(existing);

    const row = await ingestMeta(database, c.env.TMDB_API_KEY, tmdbKey);
    if (!row) return c.json({ error: "tmdb unavailable" }, 502);

    type ??= TYPE[parsed[0]];
    // Your title: seeded once from TMDB, never auto-updated.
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

  return c.json(item, 201);
});

app.patch("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") return c.json({ error: "invalid body" }, 400);

  const { status, score, liked, note, title, year, tags } = body as ItemInput;

  if (status !== undefined && !isStatus(status)) return c.json({ error: "invalid status" }, 400);
  if (score !== undefined && score !== null && !isScore(score))
    return c.json({ error: "score must be 1-10" }, 400);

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
      await database.insert(itemTags).values(clean.map((tag) => ({ itemId: id, tag })));
  }

  return c.json(item);
});

/** Cascades to tags and watch history. Unrecoverable — confirm in the UI. */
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
