import { and, asc, eq, isNull, lt, notInArray, or } from "drizzle-orm";

import type { DB } from "@/db";
import { ingestMeta } from "@/lib/meta";
import { items, meta } from "@/schema";

/**
 * Keeps air dates true for the shows people are part-way through.
 *
 * Meta is fetched once, when a title is added, and nothing refreshed it after — fine for
 * a film, wrong for a show that airs weekly, where "next episode Thursday" goes stale
 * the Friday after. So a cron walks the shows somebody is watching that TMDB still calls
 * running, oldest refresh first, a few at a time.
 *
 * A few at a time because one show costs one request plus one per season, and the free
 * plan allows 50 subrequests to an invocation. The budget stops short of that.
 */
const BUDGET = 40;
const STALE_MS = 20 * 3_600_000;
const FINISHED = ["Ended", "Canceled"];

export async function refreshAiring(database: DB, apiKey: string) {
  const cutoff = new Date(Date.now() - STALE_MS).toISOString();

  const due = await database
    .selectDistinct({ tmdbKey: meta.tmdbKey, seasons: meta.seasons, refreshedAt: meta.refreshedAt })
    .from(meta)
    .innerJoin(items, eq(items.tmdbKey, meta.tmdbKey))
    .where(
      and(
        eq(items.status, "watching"),
        eq(items.type, "show"),
        or(isNull(meta.tmdbStatus), notInArray(meta.tmdbStatus, FINISHED)),
        lt(meta.refreshedAt, cutoff),
      ),
    )
    .orderBy(asc(meta.refreshedAt))
    .limit(20);

  let spent = 0;
  const done: string[] = [];
  for (const show of due) {
    const cost = 1 + (show.seasons ?? 1);
    if (spent + cost > BUDGET) break;
    spent += cost;
    if (await ingestMeta(database, apiKey, show.tmdbKey)) done.push(show.tmdbKey);
  }
  return done;
}
