import { eq } from "drizzle-orm";
import { Hono } from "hono";

import { db } from "@/db";
import { ingestMeta } from "@/lib/meta";
import { ITEM_TYPES, STATUSES, itemTags, items } from "@/schema";
import { TYPE, parseKey } from "@/lib/tmdb";

const app = new Hono<{ Bindings: CloudflareBindings }>();

/** Untrusted — every field is validated below. */
interface ItemBody {
  tmdbKey?: string;
  type?: string;
  title?: string;
  year?: number | null;
  status?: string;
  score?: number | null;
  liked?: boolean | null;
  note?: string | null;
  tags?: unknown[];
}

const isStatus = (v: unknown): v is (typeof STATUSES)[number] =>
  STATUSES.includes(v as (typeof STATUSES)[number]);
const isType = (v: unknown): v is (typeof ITEM_TYPES)[number] =>
  ITEM_TYPES.includes(v as (typeof ITEM_TYPES)[number]);
const isScore = (v: unknown) => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= 10;

const yearOf = (releaseDate: string | null) =>
  releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;

app.get("/", async (c) => c.json(await db(c.env.DB).select().from(items)));

app.get("/tags", async (c) => c.json(await db(c.env.DB).select().from(itemTags)));

app.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") return c.json({ error: "invalid body" }, 400);

  const { tmdbKey, status, score, liked, note, tags } = body as ItemBody;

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

    // Duplicate add returns the existing row, never a second one. 11
    const [existing] = await database.select().from(items).where(eq(items.tmdbKey, tmdbKey));
    if (existing) return c.json(existing);

    const row = await ingestMeta(database, c.env.TMDB_API_KEY, tmdbKey);
    if (!row) return c.json({ error: "tmdb unavailable" }, 502);

    type ??= TYPE[parsed[0]];
    // Your title: seeded once from TMDB, never auto-updated. 9.1
    title ??= row.title;
    year ??= yearOf(row.releaseDate);
  }

  if (!isType(type)) return c.json({ error: "invalid type" }, 400);
  if (typeof title !== "string" || !title.trim()) return c.json({ error: "title required" }, 400);

  const [item] = await database
    .insert(items)
    .values({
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

  const { status, score, liked, note, title, year, tags } = body as ItemBody;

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
  const [item] = await database.update(items).set(patch).where(eq(items.id, id)).returning();
  if (!item) return c.json({ error: "not found" }, 404);

  if (Array.isArray(tags)) {
    const clean = [...new Set<string>(tags.map((t) => String(t).trim()).filter(Boolean))];
    await database.delete(itemTags).where(eq(itemTags.itemId, id));
    if (clean.length)
      await database.insert(itemTags).values(clean.map((tag) => ({ itemId: id, tag })));
  }

  return c.json(item);
});

// Cascades to tags and watch history. Unrecoverable — confirm in the UI.
app.delete("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const [item] = await db(c.env.DB).delete(items).where(eq(items.id, id)).returning();
  return item ? c.json({ deleted: item.id }) : c.json({ error: "not found" }, 404);
});

export default app;
