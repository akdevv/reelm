import { and, desc, eq, inArray } from "drizzle-orm";
import { Hono, type Context } from "hono";
import type { FeedEntry, FriendLists, FriendState, PublicUser } from "@reelm/shared";

import { db } from "@/db";
import { findPair, otherId, pair, rowsFor, stateOf } from "@/lib/friends";
import { viewer } from "@/lib/owner";
import { publicUser, type App } from "@/lib/session";
import { itemTags, items, friendships, meta, users } from "@/schema";

const app = new Hono<App>();

/** A handle is what the UI has; every route here takes one. */
const target = async (c: Context<App>) => {
  const handle = (c.req.param("handle") ?? "").toLowerCase();
  const [user] = await db(c.env.DB).select().from(users).where(eq(users.handle, handle));
  return user;
};

const now = () => new Date().toISOString();

const FEED_LIMIT = 12;
const FEED_MAX = 50;

/**
 * The friends page, in one call: accepted, waiting on you, waiting on them.
 *
 * Declined rows are in none of the three. They exist to stop a request coming back, not
 * to be looked at.
 */
app.get("/", async (c) => {
  const me = viewer(c).id;
  const database = db(c.env.DB);

  const rows = await rowsFor(database, me);
  const ids = rows.map((row) => otherId(row, me));
  const people = ids.length
    ? await database.select().from(users).where(inArray(users.id, ids))
    : [];
  const byId = new Map(people.map((u) => [u.id, publicUser(u)]));

  const lists: FriendLists = { friends: [], incoming: [], outgoing: [] };
  const bucket: Partial<Record<FriendState, PublicUser[]>> = {
    friends: lists.friends,
    incoming: lists.incoming,
    outgoing: lists.outgoing,
  };

  // Newest first, by the last thing that happened to the pair.
  const recent = [...rows].sort((a, b) =>
    (b.respondedAt ?? b.createdAt).localeCompare(a.respondedAt ?? a.createdAt),
  );
  for (const row of recent) {
    const person = byId.get(otherId(row, me));
    if (person) bucket[stateOf(row, me)]?.push(person);
  }

  return c.json(lists);
});

/**
 * What your friends have been filing, newest first.
 *
 * Nothing here checks a friendship per row: the ids are the accepted ones and nothing else
 * is ever queried, so a pending request cannot leak a title through the back of the front
 * page. Declared before the `:handle` routes so the word "feed" is never read as one.
 */
app.get("/feed", async (c) => {
  const me = viewer(c).id;
  const limit = Number(c.req.query("limit") ?? FEED_LIMIT);
  if (!Number.isInteger(limit) || limit < 1 || limit > FEED_MAX)
    return c.json({ error: `limit must be 1-${FEED_MAX}` }, 400);

  const database = db(c.env.DB);
  const rows = await rowsFor(database, me);
  const ids = rows.filter((row) => row.status === "accepted").map((row) => otherId(row, me));
  if (!ids.length) return c.json([] as FeedEntry[]);

  const found = await database
    .select({
      item: items,
      posterPath: meta.posterPath,
      runtime: meta.runtime,
      seasons: meta.seasons,
      episodes: meta.episodes,
    })
    .from(items)
    .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
    .where(inArray(items.userId, ids))
    .orderBy(desc(items.addedAt), desc(items.id))
    .limit(limit);
  if (!found.length) return c.json([] as FeedEntry[]);

  const [people, tagged] = await Promise.all([
    database.select().from(users).where(inArray(users.id, ids)),
    database
      .select()
      .from(itemTags)
      .where(
        inArray(
          itemTags.itemId,
          found.map((row) => row.item.id),
        ),
      ),
  ]);

  const byId = new Map(people.map((u) => [u.id, publicUser(u)]));
  const tagsOf = new Map<number, string[]>();
  for (const { itemId, tag } of tagged) tagsOf.set(itemId, [...(tagsOf.get(itemId) ?? []), tag]);

  const feed: FeedEntry[] = found.flatMap(({ item, ...m }) => {
    const person = byId.get(item.userId);
    return person
      ? [{ user: person, item: { ...item, ...m, tags: tagsOf.get(item.id) ?? [] } }]
      : [];
  });
  return c.json(feed);
});

/**
 * Send one. Idempotent when it is already yours to wait on.
 *
 * A request from them, sitting unanswered, is not overwritten into a second request in
 * the other direction — the answer is to accept the one that already exists, and the
 * error says so by name.
 */
app.post("/:handle", async (c) => {
  const me = viewer(c).id;
  const them = await target(c);
  if (!them) return c.json({ error: "not found" }, 404);
  if (them.id === me) return c.json({ error: "that is you" }, 400);

  const database = db(c.env.DB);
  const row = await findPair(database, me, them.id);
  const state = stateOf(row, me);

  if (state === "friends") return c.json({ error: `you and @${them.handle} are friends` }, 409);
  if (state === "outgoing") return c.json({ state });
  if (state === "incoming")
    return c.json({ error: `@${them.handle} already sent you a request`, state }, 409);
  if (state === "declined")
    return c.json({ error: "that request was already answered", state }, 409);

  const columns = pair(me, them.id);
  if (row) {
    // They asked, you declined, and now you want them after all: the same row turns
    // around rather than a second one appearing.
    await database
      .update(friendships)
      .set({ status: "pending", requestedBy: me, createdAt: now(), respondedAt: null })
      .where(and(eq(friendships.userA, columns.userA), eq(friendships.userB, columns.userB)));
  } else {
    await database.insert(friendships).values({ ...columns, requestedBy: me });
  }

  return c.json({ state: "outgoing" satisfies FriendState }, 201);
});

/**
 * Answer one. Only the side that did not send it can, and only while it is pending —
 * anything else is a 404, the same as every other row that isn't yours to touch.
 *
 * Accepting is what opens the archive; declining is final for the sender.
 */
app.patch("/:handle", async (c) => {
  const me = viewer(c).id;
  const body = await c.req.json().catch(() => null);
  const status = (body as { status?: unknown } | null)?.status;
  if (status !== "accepted" && status !== "declined")
    return c.json({ error: "status must be accepted|declined" }, 400);

  const them = await target(c);
  if (!them) return c.json({ error: "not found" }, 404);

  const database = db(c.env.DB);
  const row = await findPair(database, me, them.id);
  if (stateOf(row, me) !== "incoming") return c.json({ error: "not found" }, 404);

  const columns = pair(me, them.id);
  await database
    .update(friendships)
    .set({ status, respondedAt: now() })
    .where(and(eq(friendships.userA, columns.userA), eq(friendships.userB, columns.userB)));

  return c.json({ state: (status === "accepted" ? "friends" : "none") satisfies FriendState });
});

/**
 * Unfriend, or take back a request you sent. Both delete the row, so either side can
 * start again afterwards — a decline is the only ending that sticks, and it goes
 * through PATCH.
 */
app.delete("/:handle", async (c) => {
  const me = viewer(c).id;
  const them = await target(c);
  if (!them) return c.json({ error: "not found" }, 404);

  const database = db(c.env.DB);
  const row = await findPair(database, me, them.id);
  const state = stateOf(row, me);
  if (state !== "friends" && state !== "outgoing") return c.json({ error: "not found" }, 404);

  const columns = pair(me, them.id);
  await database
    .delete(friendships)
    .where(and(eq(friendships.userA, columns.userA), eq(friendships.userB, columns.userB)));

  return c.json({ state: "none" satisfies FriendState });
});

export default app;
