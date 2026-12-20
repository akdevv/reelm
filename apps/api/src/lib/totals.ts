import { eq } from "drizzle-orm";
import type { ProfileTotals } from "@reelm/shared";

import type { DB } from "@/db";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";
import { items, meta, metaSeasons, watches } from "@/schema";

/**
 * An archive's size (titles and hours): the only stats a stranger sees.
 * Separate from /api/stats, which shows taste and needs a friendship.
 */
export async function profileTotals(database: DB, userId: string): Promise<ProfileTotals> {
  const [rows, logged, seasons] = await Promise.all([
    database
      .select({ item: items, runtime: meta.runtime })
      .from(items)
      .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
      .where(eq(items.userId, userId)),
    // Joined, so only this user's watches are counted.
    database
      .select({ itemId: watches.itemId, season: watches.season, episode: watches.episode })
      .from(watches)
      .innerJoin(items, eq(watches.itemId, items.id))
      .where(eq(items.userId, userId)),
    database.select().from(metaSeasons),
  ]);

  const seasonsOf = new Map<string, typeof seasons>();
  for (const s of seasons) seasonsOf.set(s.tmdbKey, [...(seasonsOf.get(s.tmdbKey) ?? []), s]);

  const watchesOf = new Map<number, typeof logged>();
  for (const w of logged) watchesOf.set(w.itemId, [...(watchesOf.get(w.itemId) ?? []), w]);

  const totals: ProfileTotals = { items: 0, films: 0, shows: 0, episodes: 0, minutes: 0 };

  for (const { item, runtime } of rows) {
    const seen = seenBySeason(watchesOf.get(item.id) ?? []);
    totals.items++;
    if (item.type === "film") totals.films++;
    else {
      totals.shows++;
      totals.episodes += [...seen.values()].reduce((a, b) => a + b, 0);
    }
    totals.minutes += watchedMinutes(
      { type: item.type, status: item.status, runtime },
      item.tmdbKey ? (seasonsOf.get(item.tmdbKey) ?? []) : [],
      seen,
    );
  }

  return totals;
}
