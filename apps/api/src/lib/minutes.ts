export interface SeasonLength {
  season: number;
  episodes: number;
  minutes: number | null;
}

export interface Watchable {
  type: "film" | "show";
  status: string;
  /** Whole film, or one episode of a show. */
  runtime: number | null;
}

/** Time spent on one title. A part-watched season counts pro rata. */
export function watchedMinutes(
  item: Watchable,
  seasons: SeasonLength[],
  seen: Map<number | null, number>,
) {
  // A watchlist entry is time you haven't spent.
  if (item.type === "film") return item.status === "watched" ? (item.runtime ?? 0) : 0;

  const perEp = item.runtime ?? 0;
  const known = new Set(seasons.map((s) => s.season));
  let total = 0;

  for (const s of seasons) {
    const watched = Math.min(seen.get(s.season) ?? 0, s.episodes || Infinity);
    if (!watched) continue;
    total +=
      s.minutes && s.episodes ? Math.round((s.minutes * watched) / s.episodes) : perEp * watched;
  }

  // Episodes logged against an unknown season still count, at the per-episode rate.
  for (const [season, watched] of seen) {
    if (season === null || !known.has(season)) total += perEp * watched;
  }

  return total;
}

/** season -> distinct episodes logged. Rewatches are one episode, not two. */
export function seenBySeason(watches: { season: number | null; episode: number | null }[]) {
  const distinct = new Map<number | null, Set<number | null>>();
  for (const w of watches) {
    const set = distinct.get(w.season) ?? new Set<number | null>();
    set.add(w.episode);
    distinct.set(w.season, set);
  }
  return new Map([...distinct].map(([season, eps]) => [season, eps.size]));
}
