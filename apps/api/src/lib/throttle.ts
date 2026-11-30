import { eq, inArray, sql } from "drizzle-orm";

import type { DB } from "@/db";
import { authThrottle } from "@/schema";

/**
 * Failed password attempts, in a fixed window per key.
 *
 * Two keys per attempt: the address, so one account cannot be guessed at from many
 * places, and the IP, so one place cannot walk through many accounts. Only failures
 * count, and a success clears the address, so a person who mistypes twice and gets it
 * on the third try is never the one this slows down.
 */
const WINDOW_MS = 15 * 60_000;
const LIMITS = { email: 10, ip: 50 } as const;

type Kind = keyof typeof LIMITS;
export type ThrottleKey = { kind: Kind; value: string };

const id = ({ kind, value }: ThrottleKey) => `${kind}:${value}`;

const live = (windowStart: string) => Date.now() - Date.parse(windowStart) < WINDOW_MS;

/** True when any of the keys has used up its window. */
export async function throttled(database: DB, keys: ThrottleKey[]) {
  const rows = await database
    .select()
    .from(authThrottle)
    .where(inArray(authThrottle.key, keys.map(id)));

  return keys.some((key) => {
    const row = rows.find((r) => r.key === id(key));
    return !!row && live(row.windowStart) && row.count >= LIMITS[key.kind];
  });
}

export async function recordFailure(database: DB, keys: ThrottleKey[]) {
  const now = new Date().toISOString();
  const cutoff = new Date(Date.now() - WINDOW_MS).toISOString();

  // One upsert per key: a stale window starts over at 1, a live one counts up.
  const [first, ...rest] = keys.map((key) =>
    database
      .insert(authThrottle)
      .values({ key: id(key), count: 1, windowStart: now })
      .onConflictDoUpdate({
        target: authThrottle.key,
        set: {
          count: sql`case when ${authThrottle.windowStart} < ${cutoff} then 1 else ${authThrottle.count} + 1 end`,
          windowStart: sql`case when ${authThrottle.windowStart} < ${cutoff} then ${now} else ${authThrottle.windowStart} end`,
        },
      }),
  );
  if (first) await database.batch([first, ...rest]);
}

export const clearFailures = (database: DB, key: ThrottleKey) =>
  database.delete(authThrottle).where(eq(authThrottle.key, id(key)));
