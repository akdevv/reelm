import { and, eq, or } from "drizzle-orm";
import type { FriendState, Friendship } from "@reelm/shared";

import type { DB } from "@/db";
import { friendships } from "@/schema";

/**
 * The pair, ordered. One row per friendship means every read and write has to agree on
 * which id goes in which column, and `user_a < user_b` is the rule the table checks.
 */
export const pair = (a: number, b: number) =>
  a < b ? { userA: a, userB: b } : { userA: b, userB: a };

/** The other person in a row you are part of. */
export const otherId = (row: Pick<Friendship, "userA" | "userB">, me: number) =>
  row.userA === me ? row.userB : row.userA;

/**
 * How the pair stands from your side.
 *
 * A decline is terminal for whoever sent the request — they see `declined` and cannot
 * send it again. The person who declined sees `none`, so they can start a fresh one in
 * their own direction. That is the only way a declined pair reopens.
 */
export const stateOf = (
  row: Pick<Friendship, "status" | "requestedBy"> | undefined,
  me: number,
): FriendState => {
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  if (row.status === "declined") return row.requestedBy === me ? "declined" : "none";
  return row.requestedBy === me ? "outgoing" : "incoming";
};

/** The row for a pair, whichever way round it was stored. */
export const findPair = async (database: DB, me: number, them: number) => {
  const { userA, userB } = pair(me, them);
  const [row] = await database
    .select()
    .from(friendships)
    .where(and(eq(friendships.userA, userA), eq(friendships.userB, userB)));
  return row as Friendship | undefined;
};

/** Every row you are part of, in either column. */
export const rowsFor = (database: DB, me: number) =>
  database
    .select()
    .from(friendships)
    .where(or(eq(friendships.userA, me), eq(friendships.userB, me)));

/**
 * The one question the read routes ask. Accepted only — a pending request opens nothing.
 * Reading your own archive is not a friendship, so that case answers true up front.
 */
export const canRead = async (database: DB, viewerId: number, ownerId: number) => {
  if (viewerId === ownerId) return true;
  const row = await findPair(database, viewerId, ownerId);
  return row?.status === "accepted";
};
