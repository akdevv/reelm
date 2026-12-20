import { useState } from "react";
import type { ItemDetail, MetaSeason, Watch } from "@reelm/shared";

import { api } from "@/lib/api";

const key = (season: number, episode: number) => `${season}:${episode}`;

/**
 * Which episodes are ticked, and ticking them. Clicks paint from `pending` straight away;
 * the reload confirms, and fresh server data clears the optimistic marks.
 */
export function useWatchMarks({
  detail,
  run,
  onWritten,
}: {
  detail: ItemDetail;
  run: (write: () => Promise<unknown>, after: () => void) => void;
  onWritten: () => void;
}) {
  const [pending, setPending] = useState<Map<string, boolean>>(new Map());

  // Fresh watches replace the optimistic marks. Done during render, not in an effect, to
  // avoid a stale frame.
  const [confirmed, setConfirmed] = useState(detail.watches);
  if (confirmed !== detail.watches) {
    setConfirmed(detail.watches);
    setPending(new Map());
  }

  // Distinct episodes per season: a rewatch counts once.
  const seen = new Set<string>();
  for (const watch of detail.watches ?? []) {
    if (watch.season !== null && watch.episode !== null) seen.add(key(watch.season, watch.episode));
  }

  /** The newest watch of an episode: the one a date belongs on. */
  const latest = new Map<string, Watch>();
  for (const watch of detail.watches ?? []) {
    if (watch.season === null || watch.episode === null) continue;
    const k = key(watch.season, watch.episode);
    const held = latest.get(k);
    if (!held || watch.createdAt >= held.createdAt) latest.set(k, watch);
  }

  const dayOf = (season: number, episode: number) =>
    latest.get(key(season, episode))?.watchedOn ?? null;

  /** Only a ticked episode has a watch to date. */
  const setDay = (season: number, episode: number, day: string | null) => {
    const watch = latest.get(key(season, episode));
    if (watch) run(() => api.watch.date(watch.id, day), onWritten);
  };

  const isOn = (season: number, episode: number) =>
    pending.get(key(season, episode)) ?? seen.has(key(season, episode));

  const doneIn = (season: number, episodes: number) => {
    let count = 0;
    for (let episode = 1; episode <= episodes; episode++) if (isOn(season, episode)) count++;
    return count;
  };

  /** Paint a whole season at once, then let the bulk endpoint catch up. */
  const markSeason = (season: number, episodes: number, next: boolean) => {
    setPending((current) => {
      const draft = new Map(current);
      for (let episode = 1; episode <= episodes; episode++) draft.set(key(season, episode), next);
      return draft;
    });
    run(() => api.watch.season({ itemId: detail.id, season, watched: next }), onWritten);
  };

  const markEpisode = (season: number, episode: number, next: boolean) => {
    setPending((current) => new Map(current).set(key(season, episode), next));
    run(
      () =>
        next
          ? api.watch.add({ itemId: detail.id, season, episode })
          : api.watch.remove({ itemId: detail.id, season, episode }),
      onWritten,
    );
  };

  // ponytail: one call per season. Fine at TV sizes.
  const markAll = (seasons: MetaSeason[]) => {
    setPending((current) => {
      const draft = new Map(current);
      for (const season of seasons) {
        for (let episode = 1; episode <= season.episodes; episode++) {
          draft.set(key(season.season, episode), true);
        }
      }
      return draft;
    });
    run(async () => {
      for (const season of seasons) {
        await api.watch.season({ itemId: detail.id, season: season.season, watched: true });
      }
    }, onWritten);
  };

  return { isOn, doneIn, dayOf, setDay, markSeason, markEpisode, markAll };
}
