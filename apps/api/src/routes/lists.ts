import { and, desc, eq, inArray } from "drizzle-orm";
import { Hono } from "hono";
import {
  LIST_VISIBILITIES,
  type List,
  type ListDetail,
  type ListInput,
  type ListRow,
  type ListTitle,
  type ListVisibility,
} from "@reelm/shared";

import { db, type DB } from "@/db";
import { canRead } from "@/lib/friends";
import { ingestMeta } from "@/lib/meta";
import { ownerId, viewer } from "@/lib/owner";
import { publicUser, type App } from "@/lib/session";
import { TYPE, parseKey } from "@/lib/tmdb";
import { items, listEntries, lists, meta, users } from "@/schema";

const app = new Hono<App>();

const NAME_MAX = 80;
const NOTE_MAX = 400;
const COVER = 4;

const isVisibility = (v: unknown): v is ListVisibility =>
  LIST_VISIBILITIES.includes(v as ListVisibility);

const now = () => new Date().toISOString();

const yearOf = (releaseDate: string | null | undefined) =>
  releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;

/**
 * What this viewer may do with a list.
 * Friends can read a `friends` list, and add to it when it's `open`. Only the owner can rename, re-scope or delete.
 */
async function reach(database: DB, list: List, me: string) {
  if (list.userId === me) return { read: true, add: true, edit: true };
  const friend = list.visibility === "friends" && (await canRead(database, me, list.userId));
  return { read: friend, add: friend && list.open, edit: false };
}

/**
 * Lists plus their covers, in two reads.
 *
 * ponytail: the cover query loads every entry and slices in JS. Fine for hundreds of rows;
 * use a window function if lists get to thousands.
 */
async function decorate(database: DB, rows: List[]): Promise<ListRow[]> {
  if (!rows.length) return [];

  const ids = rows.map((row) => row.id);
  const [entries, owners] = await Promise.all([
    database
      .select({ listId: listEntries.listId, posterPath: meta.posterPath })
      .from(listEntries)
      .leftJoin(meta, eq(listEntries.tmdbKey, meta.tmdbKey))
      .where(inArray(listEntries.listId, ids))
      .orderBy(desc(listEntries.addedAt)),
    database
      .select()
      .from(users)
      .where(inArray(users.id, [...new Set(rows.map((r) => r.userId))])),
  ]);

  const byId = new Map(owners.map((u) => [u.id, publicUser(u)]));
  const cover = new Map<number, (string | null)[]>();
  const counts = new Map<number, number>();
  for (const entry of entries) {
    counts.set(entry.listId, (counts.get(entry.listId) ?? 0) + 1);
    const art = cover.get(entry.listId) ?? [];
    if (entry.posterPath && art.length < COVER) art.push(entry.posterPath);
    cover.set(entry.listId, art);
  }

  return rows.flatMap((row) => {
    const owner = byId.get(row.userId);
    return owner
      ? [{ ...row, owner, count: counts.get(row.id) ?? 0, posters: cover.get(row.id) ?? [] }]
      : [];
  });
}

const load = async (database: DB, id: number) => {
  const [row] = await database.select().from(lists).where(eq(lists.id, id));
  return row as List | undefined;
};

/** Your lists, or a friend's with `?user=<handle>`. Private lists are only shown to their owner. */
app.get("/", async (c) => {
  const me = viewer(c).id;
  const owner = ownerId(c);
  const database = db(c.env.DB);

  const rows = (await database
    .select()
    .from(lists)
    .where(
      owner === me
        ? eq(lists.userId, owner)
        : and(eq(lists.userId, owner), eq(lists.visibility, "friends")),
    )
    .orderBy(desc(lists.updatedAt))) as List[];

  return c.json(await decorate(database, rows));
});

app.post("/", async (c) => {
  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") return c.json({ error: "invalid body" }, 400);

  const { name, note, visibility, open } = body as ListInput;
  const clean = typeof name === "string" ? name.trim() : "";
  if (!clean) return c.json({ error: "name required" }, 400);
  if (clean.length > NAME_MAX) return c.json({ error: `name must be under ${NAME_MAX}` }, 400);
  if (visibility !== undefined && !isVisibility(visibility))
    return c.json({ error: "invalid visibility" }, 400);
  if (note != null && (typeof note !== "string" || note.length > NOTE_MAX))
    return c.json({ error: `note must be under ${NOTE_MAX}` }, 400);

  const [row] = await db(c.env.DB)
    .insert(lists)
    .values({
      userId: viewer(c).id,
      name: clean,
      note: note?.trim() || null,
      ...(visibility ? { visibility } : {}),
      open: open ?? false,
    })
    .returning();

  return c.json(row, 201);
});

/** One list and its entries. No access answers 404, so the id doesn't confirm the list exists. */
app.get("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const me = viewer(c).id;
  const database = db(c.env.DB);
  const list = await load(database, id);
  if (!list) return c.json({ error: "not found" }, 404);

  const can = await reach(database, list, me);
  if (!can.read) return c.json({ error: "not found" }, 404);

  const entries = await database
    .select({ entry: listEntries, meta })
    .from(listEntries)
    .leftJoin(meta, eq(listEntries.tmdbKey, meta.tmdbKey))
    .where(eq(listEntries.listId, id))
    .orderBy(desc(listEntries.addedAt));

  // One read each for who added what and what you own, not one per row.
  const keys = entries.map((row) => row.entry.tmdbKey);
  const [people, mine] = await Promise.all([
    database
      .select()
      .from(users)
      .where(inArray(users.id, [...new Set(entries.map((row) => row.entry.addedBy))])),
    keys.length
      ? database
          .select({ id: items.id, tmdbKey: items.tmdbKey })
          .from(items)
          .where(and(eq(items.userId, me), inArray(items.tmdbKey, keys)))
      : [],
  ]);

  const byId = new Map(people.map((u) => [u.id, publicUser(u)]));
  const itemBy = new Map(mine.map((row) => [row.tmdbKey, row.id]));

  const titles: ListTitle[] = entries.map(({ entry, meta: m }) => ({
    tmdbKey: entry.tmdbKey,
    // The key holds the kind, so a title without meta still knows it.
    type: TYPE[parseKey(entry.tmdbKey)?.[0] ?? "movie"],
    title: m?.title ?? entry.tmdbKey,
    year: yearOf(m?.releaseDate),
    posterPath: m?.posterPath ?? null,
    addedBy: byId.get(entry.addedBy) ?? null,
    addedAt: entry.addedAt,
    itemId: itemBy.get(entry.tmdbKey) ?? null,
  }));

  const [row] = await decorate(database, [list]);
  const body: ListDetail = { ...row, titles, canAdd: can.add, canEdit: can.edit };
  return c.json(body);
});

/** Owner only. */
app.patch("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const body = await c.req.json().catch(() => null);
  if (!body || typeof body !== "object") return c.json({ error: "invalid body" }, 400);

  const { name, note, visibility, open } = body as ListInput;
  if (visibility !== undefined && !isVisibility(visibility))
    return c.json({ error: "invalid visibility" }, 400);
  if (note != null && (typeof note !== "string" || note.length > NOTE_MAX))
    return c.json({ error: `note must be under ${NOTE_MAX}` }, 400);

  const patch: Record<string, unknown> = { updatedAt: now() };
  if (typeof name === "string") {
    const clean = name.trim();
    if (!clean) return c.json({ error: "name required" }, 400);
    if (clean.length > NAME_MAX) return c.json({ error: `name must be under ${NAME_MAX}` }, 400);
    patch.name = clean;
  }
  if (note !== undefined) patch.note = note?.trim() || null;
  if (visibility !== undefined) patch.visibility = visibility;
  if (open !== undefined) patch.open = !!open;

  const [row] = await db(c.env.DB)
    .update(lists)
    .set(patch)
    .where(and(eq(lists.id, id), eq(lists.userId, viewer(c).id)))
    .returning();
  return row ? c.json(row) : c.json({ error: "not found" }, 404);
});

/** Owner only. Deletes the entries; nobody's archive changes. */
app.delete("/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const [row] = await db(c.env.DB)
    .delete(lists)
    .where(and(eq(lists.id, id), eq(lists.userId, viewer(c).id)))
    .returning();
  return row ? c.json({ deleted: row.id }) : c.json({ error: "not found" }, 404);
});

/**
 * Add a title. The owner always can; friends can when the list is open.
 * Fetches meta if missing, so a list can hold titles nobody has archived.
 */
app.post("/:id/entries", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);

  const body = await c.req.json().catch(() => null);
  const tmdbKey = (body as { tmdbKey?: unknown } | null)?.tmdbKey;
  if (typeof tmdbKey !== "string" || !parseKey(tmdbKey))
    return c.json({ error: "invalid tmdbKey" }, 400);

  const me = viewer(c).id;
  const database = db(c.env.DB);
  const list = await load(database, id);
  if (!list) return c.json({ error: "not found" }, 404);

  const can = await reach(database, list, me);
  if (!can.read) return c.json({ error: "not found" }, 404);
  if (!can.add) return c.json({ error: "this list is not open to you" }, 403);

  const [known] = await database.select().from(meta).where(eq(meta.tmdbKey, tmdbKey));
  if (!known && !(await ingestMeta(database, c.env.TMDB_API_KEY, tmdbKey)))
    return c.json({ error: "tmdb unavailable" }, 502);

  // Adding a title twice is not an error and doesn't add a second row.
  await database
    .insert(listEntries)
    .values({ listId: id, tmdbKey, addedBy: me })
    .onConflictDoNothing();
  await database.update(lists).set({ updatedAt: now() }).where(eq(lists.id, id));

  return c.json({ listId: id, tmdbKey }, 201);
});

/** The owner can remove anything; others only what they added. */
app.delete("/:id/entries/:tmdbKey", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id)) return c.json({ error: "bad id" }, 400);
  const tmdbKey = decodeURIComponent(c.req.param("tmdbKey"));

  const me = viewer(c).id;
  const database = db(c.env.DB);
  const list = await load(database, id);
  if (!list) return c.json({ error: "not found" }, 404);

  const can = await reach(database, list, me);
  if (!can.read) return c.json({ error: "not found" }, 404);

  const [row] = await database
    .delete(listEntries)
    .where(
      and(
        eq(listEntries.listId, id),
        eq(listEntries.tmdbKey, tmdbKey),
        can.edit ? undefined : eq(listEntries.addedBy, me),
      ),
    )
    .returning();
  if (!row) return c.json({ error: "not found" }, 404);

  await database.update(lists).set({ updatedAt: now() }).where(eq(lists.id, id));
  return c.json({ deleted: tmdbKey });
});

export default app;
