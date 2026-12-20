import { and, eq, ne, or, sql, type AnyColumn } from "drizzle-orm";
import { Hono } from "hono";
import type { UserCard, UserProfile } from "@reelm/shared";

import { db } from "@/db";
import { findPair, otherId, rowsFor, stateOf } from "@/lib/friends";
import { viewer } from "@/lib/owner";
import { publicUser, type App } from "@/lib/session";
import { profileTotals } from "@/lib/totals";
import { users } from "@/schema";

const app = new Hono<App>();

const LIMIT = 20;

/** Escape LIKE wildcards so "a_b" matches literally. */
const like = (column: AnyColumn, q: string) =>
  sql`${column} like ${`%${q.replace(/[\\%_]/g, "\\$&")}%`} escape '\\'`;

/** Find people by handle or name (substring match). You're never in your own results. */
app.get("/", async (c) => {
  const q = c.req.query("q")?.trim().toLowerCase() ?? "";
  if (!q) return c.json([] as UserCard[]);

  const me = viewer(c).id;
  const database = db(c.env.DB);

  const found = await database
    .select()
    .from(users)
    .where(and(or(like(users.handle, q), like(users.name, q)), ne(users.id, me)))
    .orderBy(users.handle)
    .limit(LIMIT);
  if (!found.length) return c.json([] as UserCard[]);

  // One read for all pairs, not one per row.
  const rows = await rowsFor(database, me);
  const stateBy = new Map(rows.map((row) => [otherId(row, me), stateOf(row, me)]));

  const cards: UserCard[] = found.map((user) => ({
    ...publicUser(user),
    state: stateBy.get(user.id) ?? "none",
  }));
  return c.json(cards);
});

/**
 * A user's public profile: name, handle, avatar, join date and archive size.
 * What's in the archive stays behind an accepted friendship.
 */
app.get("/:handle", async (c) => {
  const handle = c.req.param("handle").toLowerCase();
  const database = db(c.env.DB);

  const [user] = await database.select().from(users).where(eq(users.handle, handle));
  if (!user) return c.json({ error: "not found" }, 404);

  const me = viewer(c).id;
  const [totals, row] = await Promise.all([
    profileTotals(database, user.id),
    user.id === me ? undefined : findPair(database, me, user.id),
  ]);

  const body: UserProfile = {
    ...publicUser(user),
    state: user.id === me ? "none" : stateOf(row, me),
    totals,
  };
  return c.json(body);
});

export default app;
