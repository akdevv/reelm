import { and, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { WatchInput } from "@reelm/shared";

import { db } from "@/db";
import { ownerId, viewer } from "@/lib/owner";
import type { App } from "@/lib/session";
import { chunked } from "@/lib/chunk";
import { items, metaSeasons, watches } from "@/schema";
import { readDay } from "@/lib/dates";
import { syncStatus } from "@/lib/status";

const app = new Hono<App>();

const num = (v: string | undefined) => (v === undefined || v === "" ? null : Number(v));

/** Number.isInteger doesn't narrow types. */
const isId = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

app.get("/", async (c) =>
  c.json(
    (
      await db(c.env.DB)
        .select({ watch: watches })
        .from(watches)
        .innerJoin(items, eq(watches.itemId, items.id))
        .where(eq(items.userId, ownerId(c)))
    ).map((r) => r.watch),
  ),
);

/** A film or one episode. Repeats are rewatches, so no dedupe. */
app.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { itemId, season, episode, note } = (body ?? {}) as WatchInput;
  if (!isId(itemId)) return c.json({ error: "itemId required" }, 400);
  const watchedOn = readDay((body as WatchInput | null)?.watchedOn);
  if (watchedOn === false) return c.json({ error: "watchedOn must be a past YYYY-MM-DD" }, 400);

  const database = db(c.env.DB);
  const [item] = await database
    .select()
    .from(items)
    .where(and(eq(items.id, itemId), eq(items.userId, viewer(c).id)));
  if (!item) return c.json({ error: "not found" }, 404);

  const [row] = await database
    .insert(watches)
    .values({
      itemId,
      season: season ?? null,
      episode: episode ?? null,
      watchedOn: watchedOn ?? null,
      note: note ?? null,
    })
    .returning();

  await syncStatus(database, itemId);
  return c.json(row, 201);
});

/** Date one watch after the fact, or clear its date. The only thing about it you can change. */
app.patch("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);
  const body = await c.req.json().catch(() => null);
  const watchedOn = readDay((body as WatchInput | null)?.watchedOn);
  if (watchedOn === undefined || watchedOn === false)
    return c.json({ error: "watchedOn must be a past YYYY-MM-DD, or null" }, 400);

  const database = db(c.env.DB);
  const [owned] = await database
    .select({ id: watches.id })
    .from(watches)
    .innerJoin(items, eq(watches.itemId, items.id))
    .where(and(eq(watches.id, id), eq(items.userId, viewer(c).id)));
  if (!owned) return c.json({ error: "not found" }, 404);

  const [row] = await database
    .update(watches)
    .set({ watchedOn })
    .where(eq(watches.id, id))
    .returning();
  return c.json(row);
});

/** Drops every row for the episode, rewatches included. */
app.delete("/", async (c) => {
  const itemId = num(c.req.query("itemId"));
  const season = num(c.req.query("season"));
  const episode = num(c.req.query("episode"));
  if (!isId(itemId)) return c.json({ error: "itemId required" }, 400);

  const database = db(c.env.DB);
  const [item] = await database
    .select({ id: items.id })
    .from(items)
    .where(and(eq(items.id, itemId), eq(items.userId, viewer(c).id)));
  if (!item) return c.json({ error: "not found" }, 404);

  const deleted = await database
    .delete(watches)
    .where(
      and(
        eq(watches.itemId, itemId),
        ...(season === null ? [] : [eq(watches.season, season)]),
        ...(episode === null ? [] : [eq(watches.episode, episode)]),
      ),
    )
    .returning();

  await syncStatus(database, itemId);
  return c.json({ deleted: deleted.length });
});

/** Episode count comes from meta_season. */
app.post("/season", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { itemId, season, watched = true } = (body ?? {}) as WatchInput;
  if (!isId(itemId) || !isId(season)) return c.json({ error: "itemId and season required" }, 400);
  const watchedOn = readDay((body as WatchInput | null)?.watchedOn);
  if (watchedOn === false) return c.json({ error: "watchedOn must be a past YYYY-MM-DD" }, 400);

  const database = db(c.env.DB);
  const [item] = await database
    .select()
    .from(items)
    .where(and(eq(items.id, itemId), eq(items.userId, viewer(c).id)));
  if (!item) return c.json({ error: "not found" }, 404);

  if (!watched) {
    const deleted = await database
      .delete(watches)
      .where(and(eq(watches.itemId, itemId), eq(watches.season, season)))
      .returning();
    await syncStatus(database, itemId);
    return c.json({ deleted: deleted.length });
  }

  if (!item.tmdbKey) return c.json({ error: "no metadata for this item" }, 400);
  const [meta] = await database
    .select()
    .from(metaSeasons)
    .where(and(eq(metaSeasons.tmdbKey, item.tmdbKey), eq(metaSeasons.season, season)));
  if (!meta) return c.json({ error: "unknown season" }, 404);

  const already = new Set(
    (
      await database
        .select()
        .from(watches)
        .where(and(eq(watches.itemId, itemId), eq(watches.season, season)))
    ).map((w) => w.episode),
  );

  const missing = Array.from({ length: meta.episodes }, (_, i) => i + 1).filter(
    (episode) => !already.has(episode),
  );
  // Four bound values a row now: item, season, episode and the day.
  for (const batch of chunked(missing, 4)) {
    await database
      .insert(watches)
      .values(batch.map((episode) => ({ itemId, season, episode, watchedOn: watchedOn ?? null })));
  }

  await syncStatus(database, itemId);
  return c.json({ marked: missing.length });
});

export default app;
