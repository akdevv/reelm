import { eq } from "drizzle-orm";
import type { ProfileTotals } from "@reelm/shared";

import type { DB } from "@/db";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";
import { items, meta, metaSeasons, watches } from "@/schema";

/**
 * The size of an archive: what a profile rail reads, and the only part of it a stranger
 * is shown.
 *
 * Deliberately not GET /api/stats. That fold is private until a friendship is accepted
 * and carries taste — scores, genres, favourites — where this carries none: how many
 * titles, and how long. The minute maths itself is shared, so the two can never disagree
 * about what an hour is.
 */
export async function profileTotals(database: DB, userId: number): Promise<ProfileTotals> {
  const [rows, logged, seasons] = await Promise.all([
    database
      .select({ item: items, runtime: meta.runtime })
      .from(items)
      .leftJoin(meta, eq(items.tmdbKey, meta.tmdbKey))
      .where(eq(items.userId, userId)),
    // Joined, not read whole: another account's history must not reach the fold.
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
