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

/** `%` and `_` are LIKE wildcards — a search for "a_b" means the literal. */
const like = (column: AnyColumn, q: string) =>
  sql`${column} like ${`%${q.replace(/[\\%_]/g, "\\$&")}%`} escape '\\'`;

/**
 * Find people. Substring, not prefix: handles are short and half-remembered — and the
 * name counts too, because you know what your friends are called more reliably than what
 * they push code under.
 *
 * Yourself is never in the results — you cannot be your own friend, and seeing your own
 * row with an Add button next to it reads as a bug.
 */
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

  // One read for every pair at once, rather than a lookup per row.
  const rows = await rowsFor(database, me);
  const stateBy = new Map(rows.map((row) => [otherId(row, me), stateOf(row, me)]));

  const cards: UserCard[] = found.map((user) => ({
    ...publicUser(user),
    state: stateBy.get(user.id) ?? "none",
  }));
  return c.json(cards);
});

/**
 * Who a handle belongs to.
 *
 * Public to anyone signed in, friend or not: name, handle, avatar, joined, and how big
 * the archive is. Everything that says what is *in* it — titles, scores, notes, history,
 * the stats fold — stays behind an accepted friendship and 404s until then.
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
