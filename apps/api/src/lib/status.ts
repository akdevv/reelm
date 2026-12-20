import { and, eq, gt } from "drizzle-orm";

import type { DB } from "@/db";
import { items, metaSeasons, watches } from "@/schema";

/** `dropped` is only ever set by the user; it stays until an episode is logged. */
export async function syncStatus(database: DB, itemId: number) {
  const [item] = await database.select().from(items).where(eq(items.id, itemId));
  if (!item) return;

  const logged = await database.select().from(watches).where(eq(watches.itemId, itemId));
  const hasWatches = logged.length > 0;

  let next = item.status;

  if (item.type === "film") {
    if (hasWatches) next = "watched";
    else if (item.status === "watched") next = "watchlist";
  } else {
    // Season 0 is specials: trackable, but never blocks completion.
    const seasons = item.tmdbKey
      ? await database
          .select()
          .from(metaSeasons)
          .where(and(eq(metaSeasons.tmdbKey, item.tmdbKey), gt(metaSeasons.season, 0)))
      : [];

    const complete =
      seasons.length > 0 &&
      seasons.every((s) => {
        const seen = new Set(logged.filter((w) => w.season === s.season).map((w) => w.episode));
        return seen.size >= s.episodes;
      });

    if (complete) next = "watched";
    else if (hasWatches) next = "watching";
    else if (item.status === "watched" || item.status === "watching") next = "watchlist";
  }

  if (next === item.status) return;

  await database
    .update(items)
    .set({ status: next, updatedAt: new Date().toISOString() })
    .where(eq(items.id, itemId));
}
