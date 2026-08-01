import { and, eq } from "drizzle-orm";
import { Hono } from "hono";

import { db } from "@/db";
import { items, metaSeasons, watches } from "@/schema";
import { syncStatus } from "@/lib/status";

const app = new Hono<{ Bindings: CloudflareBindings }>();

/** Untrusted — every field is re-checked below. */
interface WatchBody {
  itemId?: number;
  season?: number | null;
  episode?: number | null;
  watchedOn?: string | null;
  note?: string | null;
  watched?: boolean;
}

const num = (v: string | undefined) => (v === undefined || v === "" ? null : Number(v));

/** Number.isInteger doesn't narrow types. */
const isId = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);

app.get("/", async (c) => c.json(await db(c.env.DB).select().from(watches)));

/** A film or one episode. Repeats are rewatches, so no dedupe. 9.2 */
app.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { itemId, season, episode, watchedOn, note } = (body ?? {}) as WatchBody;
  if (!isId(itemId)) return c.json({ error: "itemId required" }, 400);

  const database = db(c.env.DB);
  const [item] = await database.select().from(items).where(eq(items.id, itemId));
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

/** Drops every row for the episode, rewatches included. 13.1 */
app.delete("/", async (c) => {
  const itemId = num(c.req.query("itemId"));
  const season = num(c.req.query("season"));
  const episode = num(c.req.query("episode"));
  if (!isId(itemId)) return c.json({ error: "itemId required" }, 400);

  const database = db(c.env.DB);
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

/** Episode count comes from meta_season. 5 */
app.post("/season", async (c) => {
  const body = await c.req.json().catch(() => null);
  const { itemId, season, watched = true } = (body ?? {}) as WatchBody;
  if (!isId(itemId) || !isId(season)) return c.json({ error: "itemId and season required" }, 400);

  const database = db(c.env.DB);
  const [item] = await database.select().from(items).where(eq(items.id, itemId));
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
  if (missing.length)
    await database.insert(watches).values(missing.map((episode) => ({ itemId, season, episode })));

  await syncStatus(database, itemId);
  return c.json({ marked: missing.length });
});

export default app;
