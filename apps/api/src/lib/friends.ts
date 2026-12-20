import { and, eq, or } from "drizzle-orm";
import type { FriendState, Friendship } from "@reelm/shared";

import type { DB } from "@/db";
import { friendships } from "@/schema";

/** One row per friendship, ordered so `user_a < user_b`. The table checks this. */
export const pair = (a: string, b: string) =>
  a < b ? { userA: a, userB: b } : { userA: b, userB: a };

export const otherId = (row: Pick<Friendship, "userA" | "userB">, me: string) =>
  row.userA === me ? row.userB : row.userA;

/**
 * How the pair stands from your side.
 * A decline is final for the sender. The person who declined sees `none` and can send their own request.
 */
export const stateOf = (
  row: Pick<Friendship, "status" | "requestedBy"> | undefined,
  me: string,
): FriendState => {
  if (!row) return "none";
  if (row.status === "accepted") return "friends";
  if (row.status === "declined") return row.requestedBy === me ? "declined" : "none";
  return row.requestedBy === me ? "outgoing" : "incoming";
};

export const findPair = async (database: DB, me: string, them: string) => {
  const { userA, userB } = pair(me, them);
  const [row] = await database
    .select()
    .from(friendships)
    .where(and(eq(friendships.userA, userA), eq(friendships.userB, userB)));
  return row as Friendship | undefined;
};

export const rowsFor = (database: DB, me: string) =>
  database
    .select()
    .from(friendships)
    .where(or(eq(friendships.userA, me), eq(friendships.userB, me)));

/** Only an accepted friendship opens an archive. You can always read your own. */
export const canRead = async (database: DB, viewerId: string, ownerId: string) => {
  if (viewerId === ownerId) return true;
  const row = await findPair(database, viewerId, ownerId);
  return row?.status === "accepted";
};
