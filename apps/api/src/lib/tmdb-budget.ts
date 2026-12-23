import { sql } from "drizzle-orm";

import type { DB } from "@/db";
import { tmdbBudget } from "@/schema";

/**
 * TMDB allows roughly 40 requests a second. Every import on the site shares this smaller
 * allowance, so any number of people importing at once stays well clear of it.
 * It lives in one D1 row because Workers don't share memory.
 */
export const PER_SECOND = 15;
/** The shortest pause after TMDB says to slow down. */
const MIN_PAUSE_MS = 10_000;

/** Takes `n` requests from this second's allowance. False when it's spent or paused. */
async function take(database: DB, n: number) {
  const now = Date.now();
  const second = Math.floor(now / 1000);
  const taken = await database
    .insert(tmdbBudget)
    .values({ id: 1, second, used: n })
    .onConflictDoUpdate({
      target: tmdbBudget.id,
      set: {
        second: sql`max(${tmdbBudget.second}, ${second})`,
        used: sql`case when ${tmdbBudget.second} >= ${second} then ${tmdbBudget.used} + ${n} else ${n} end`,
      },
      setWhere: sql`${tmdbBudget.pausedUntil} <= ${now} and (${tmdbBudget.second} < ${second} or ${tmdbBudget.used} + ${n} <= ${PER_SECOND})`,
    })
    .returning({ used: tmdbBudget.used });
  return taken.length > 0;
}

/** Like `take`, but waits for the next second once before giving up. */
export async function reserve(database: DB, n: number) {
  if (await take(database, n)) return true;
  await new Promise((resolve) => setTimeout(resolve, 1000 - (Date.now() % 1000)));
  return take(database, n);
}

/** TMDB answered 429: every import waits, for as long as it asked. */
export async function pause(database: DB, waitMs: number) {
  const pausedUntil = Date.now() + Math.max(waitMs, MIN_PAUSE_MS);
  await database
    .insert(tmdbBudget)
    .values({ id: 1, second: 0, used: 0, pausedUntil })
    .onConflictDoUpdate({
      target: tmdbBudget.id,
      set: { pausedUntil: sql`max(${tmdbBudget.pausedUntil}, ${pausedUntil})` },
    });
}
