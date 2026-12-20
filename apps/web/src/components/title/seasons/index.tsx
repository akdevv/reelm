import type { ItemDetail } from "@reelm/shared";
import { useEffect, useRef, useState } from "react";
import { LuCheck, LuLayers } from "react-icons/lu";

import EpisodeProgress from "@/components/title/seasons/progress-strip";
import SeasonRow from "@/components/title/seasons/season-row";
import { useWatchMarks } from "@/components/title/seasons/use-watch-marks";
import { ChipButton } from "@/components/ui/chip";
import { CAPTION } from "@/components/ui/label";
import Section from "@/components/ui/section";
import { api } from "@/lib/api";
import { showTmdbId, type TmdbSeason } from "@/lib/tmdb";

/**
 * Episode tracking for shows. Season counts come from the archive; episode details from
 * TMDB, fetched per season only when opened.
 */
export default function Seasons({
  detail,
  busy,
  run,
  onWritten,
  readOnly = false,
}: {
  detail: ItemDetail;
  busy: boolean;
  run: (write: () => Promise<unknown>, after: () => void) => void;
  /** Fires after a season write, so the item and its status can refresh. */
  onWritten: () => void;
  /** A friend's show: progress is shown in full, without the ticks. */
  readOnly?: boolean;
}) {
  // Any number of seasons can be open at once.
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [loaded, setLoaded] = useState<Map<number, TmdbSeason>>(new Map());
  const inFlight = useRef<Set<number>>(new Set());

  const { isOn, doneIn, dayOf, setDay, markSeason, markEpisode, markAll } = useWatchMarks({
    detail,
    run,
    onWritten,
  });

  const tmdbId = showTmdbId(detail.tmdbKey);

  // Each season is fetched once and kept.
  useEffect(() => {
    if (!tmdbId) return;
    for (const season of open) {
      if (loaded.has(season) || inFlight.current.has(season)) continue;
      inFlight.current.add(season);
      api.tmdb
        .season(tmdbId, season)
        .then((data) => setLoaded((current) => new Map(current).set(season, data)))
        .finally(() => inFlight.current.delete(season));
    }
  }, [open, tmdbId, loaded]);

  const seasons = detail.seasons ?? [];
  if (seasons.length === 0) return null;

  // Season 0 is specials: trackable, but never blocks completion.
  const runs = seasons.filter((season) => season.season > 0);
  const totalEpisodes = runs.reduce((sum, season) => sum + season.episodes, 0);
  const doneEpisodes = runs.reduce((sum, s) => sum + doneIn(s.season, s.episodes), 0);
  const doneSeasons = runs.filter(
    (season) => season.episodes > 0 && doneIn(season.season, season.episodes) >= season.episodes,
  ).length;
  const unfinished = runs.filter(
    (season) => doneIn(season.season, season.episodes) < season.episodes,
  );

  const toggleOpen = (season: number) =>
    setOpen((current) => {
      const draft = new Set(current);
      if (!draft.delete(season)) draft.add(season);
      return draft;
    });

  return (
    <Section
      title="Seasons"
      icon={<LuLayers size={14} strokeWidth={2} />}
      aside={
        !readOnly &&
        unfinished.length > 0 && (
          <ChipButton disabled={busy} onClick={() => markAll(unfinished)}>
            <LuCheck size={11} strokeWidth={2.4} aria-hidden="true" />
            Mark all
          </ChipButton>
        )
      }
    >
      <div className="mb-5">
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <span className={CAPTION}>Episodes watched</span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-[19px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-ink">
              {doneEpisodes}
            </span>
            <span className="font-mono text-[11px] text-ink-3">/ {totalEpisodes}</span>
          </span>
        </div>

        <EpisodeProgress
          seasons={seasons}
          filled={(season) =>
            season.episodes > 0 ? doneIn(season.season, season.episodes) / season.episodes : 0
          }
        />

        {/* The seasons line only while still in progress. */}
        {doneSeasons < runs.length && (
          <p className="mt-2 font-mono text-[10.5px] text-ink-3">
            <span className="tabular-nums text-ink-2">{doneSeasons}</span> of {runs.length} seasons
            finished
          </p>
        )}
      </div>

      <ul>
        {seasons.map((season) => (
          <SeasonRow
            key={season.season}
            season={season}
            data={loaded.get(season.season)}
            done={doneIn(season.season, season.episodes)}
            expanded={open.has(season.season)}
            busy={busy}
            readOnly={readOnly}
            isOn={(episode) => isOn(season.season, episode)}
            dayOf={(episode) => dayOf(season.season, episode)}
            onDay={(episode, day) => setDay(season.season, episode, day)}
            onToggleOpen={() => toggleOpen(season.season)}
            onMarkSeason={(next) => markSeason(season.season, season.episodes, next)}
            onMarkEpisode={(episode, next) => markEpisode(season.season, episode, next)}
          />
        ))}
      </ul>
    </Section>
  );
}
