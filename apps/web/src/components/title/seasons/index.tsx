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
 * The one question a film never asks: how far in are you. A row of season pills answered
 * it in the crudest possible way — a whole season was the smallest thing you could tick,
 * and nothing on screen said what any of those episodes were.
 *
 * Season counts come from the archive, which has them the moment the page loads. Episode
 * frames and air dates come from TMDB, once per season and only for the seasons you have
 * actually opened; there is no reason to fetch sixty episodes to draw five shut rows.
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
  /** Fires after a season write lands, so the item (and its derived status) can catch up. */
  onWritten: () => void;
  /**
   * A friend's show. How far in they are is the most interesting thing on the page, so it
   * is still drawn in full — only the ticks that would move it go.
   */
  readOnly?: boolean;
}) {
  // Open as many as you like, and they stay open — comparing two seasons is a normal thing
  // to want, and an accordion that shuts the last one is just a tab strip.
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [loaded, setLoaded] = useState<Map<number, TmdbSeason>>(new Map());
  const inFlight = useRef<Set<number>>(new Set());

  const { isOn, doneIn, dayOf, setDay, markSeason, markEpisode, markAll } = useWatchMarks({
    detail,
    run,
    onWritten,
  });

  const tmdbId = showTmdbId(detail.tmdbKey);

  // Each season is fetched once and kept. Re-opening one is free.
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

  // Season 0 is specials: trackable, but it never blocks completion.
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
      {/* The run, whole, before it is broken into seasons. The count is set the way the
          score is on the take card — sans, tight, tabular — because it is the same kind of
          fact: a reading, not a label. */}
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

        {/* The seasons line is only worth a line while it is still in progress. Sat under
            "32 / 32" it said the same thing a third time, after the number and the bar had
            both already said it. */}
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
