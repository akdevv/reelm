import type { ItemDetail, MetaSeason } from "@reelm/shared";
import { useEffect, useRef, useState } from "react";
import { LuCheck, LuChevronDown, LuLayers, LuStar } from "react-icons/lu";

import { runtime } from "@/components/archive/item-facts";
import FilmSection, { CHIP_BUTTON } from "@/components/film/film-section";
import { Bone } from "@/components/film/skeletons";
import { api } from "@/lib/api";
import { shortDate, showTmdbId, tmdbImage, type TmdbEpisode, type TmdbSeason } from "@/lib/tmdb";

const key = (season: number, episode: number) => `${season}:${episode}`;

/** The separator between facts, quieter than the facts it separates. */
const Dot = () => (
  <span aria-hidden="true" className="text-ink-3/30">
    ·
  </span>
);

/**
 * The run, as one ruled bar broken at the season joins. Each segment is as wide as its
 * season is long and fills by the fraction watched, so a six-episode season and a
 * ninety-episode one both draw something legible — the per-episode cells this replaced
 * were finger-wide on a short show and sub-pixel on a long one.
 *
 * A plain bar could say 39%. This says which season you stopped in.
 */
function Strip({
  seasons,
  filled,
}: {
  seasons: MetaSeason[];
  filled: (season: MetaSeason) => number;
}) {
  return (
    <span aria-hidden="true" className="flex h-1 items-stretch gap-1">
      {seasons.map((season) => {
        const part = filled(season);
        return (
          <span
            key={season.season}
            style={{ flexGrow: Math.max(season.episodes, 1) }}
            className="relative min-w-1 overflow-hidden rounded-full bg-line-soft"
          >
            <span
              style={{ transform: `scaleX(${part})` }}
              className="block h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none"
            />
          </span>
        );
      })}
    </span>
  );
}

/**
 * The frame TMDB keeps for an episode, with the tick that marks it sat in its corner.
 *
 * The tick belongs on the still rather than out at the end of the row: it is a mark on
 * the thing, the way you would tick a listing, and out there it had a hundred pixels of
 * nothing on either side of it.
 *
 * A watched still is dimmed, not lit. In a season list the thing you are scanning for is
 * what to put on next, so the episodes you have seen should recede — a tick and a wash of
 * accent on every finished row made the whole column shout the one thing you already knew.
 */
function Still({ path, number, on }: { path: string | null; number: number; on: boolean }) {
  const src = tmdbImage(path, "w300");
  const [failed, setFailed] = useState(false);

  return (
    <span
      // Stretches to the row rather than holding 16:9, so the only space above and below
      // it is the row's own padding — a frame that kept its ratio left a gap under it
      // that read as a mistake. The floor is that ratio at this width, so a short episode
      // still gets a frame the right shape; the image crops to whatever it ends up.
      //
      // Radius is the row's minus its padding, so the two curves are concentric rather
      // than one tight corner sitting inside a much rounder one.
      className="relative min-h-[81px] w-36 flex-none self-stretch overflow-hidden rounded-[6px] bg-raised max-sm:min-h-[54px] max-sm:w-24"
    >
      <span
        className={`absolute inset-0 transition-opacity duration-200 ease-out ${
          on ? "opacity-40 group-hover/ep:opacity-65" : "opacity-100"
        }`}
      >
        <span className="absolute inset-0 grid place-items-center font-mono text-[13px] text-ink-3/40">
          {number}
        </span>

        {src && !failed && (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 size-full object-cover"
          />
        )}
      </span>

      {/* Frosted, so it holds on a bright frame and a dark one alike — and it never dims
          with the still, because the mark is the one thing that must stay readable. */}
      <span
        aria-hidden="true"
        className={`absolute top-1.5 left-1.5 grid size-5 place-items-center rounded-full border backdrop-blur-md transition-[background-color,border-color,color,opacity] duration-200 ease-out ${
          on
            ? "border-transparent bg-ink/85 text-canvas"
            : "border-media-ink/25 bg-media-fill text-transparent opacity-0 group-hover/ep:opacity-100 group-focus-visible/ep:opacity-100"
        }`}
      >
        <LuCheck size={11} strokeWidth={3} />
      </span>
    </span>
  );
}

/** One episode: the frame, what it is called, and what it costs. */
function Episode({
  episode,
  on,
  busy,
  index,
  onToggle,
}: {
  episode: TmdbEpisode;
  on: boolean;
  busy: boolean;
  index: number;
  onToggle: () => void;
}) {
  const air = shortDate(episode.air_date);
  const rating = episode.vote_average ? episode.vote_average.toFixed(1) : null;

  return (
    <li
      style={{ animationDelay: `${Math.min(index, 12) * 20}ms` }}
      className="animate-[rise_260ms_var(--ease-out)_backwards]"
    >
      <button
        type="button"
        aria-pressed={on}
        disabled={busy}
        onClick={onToggle}
        className="group/ep flex w-full gap-3.5 rounded-md p-2 text-left outline-none transition-colors duration-200 ease-out hover:bg-raised/50 focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-60"
      >
        <Still path={episode.still_path ?? null} number={episode.episode_number} on={on} />

        {/* Title alone on its line. The number used to sit against it in mono at a
            different size and weight, which read as two headings colliding; it is a fact
            about the episode, so it sits with the other facts. */}
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 py-0.5">
          <span
            className={`truncate text-[14px] leading-snug font-medium tracking-[-0.012em] transition-colors duration-200 ease-out ${
              on ? "text-ink-3" : "text-ink"
            }`}
          >
            {episode.name || `Episode ${episode.episode_number}`}
          </span>

          {episode.overview && (
            <span
              // Capped rather than run to the column's edge: past about seventy
              // characters the eye loses the line it is on coming back, and on a wide
              // screen this was running to well over a hundred.
              className={`line-clamp-2 max-w-[68ch] text-[12.5px] leading-[1.55] transition-colors duration-200 ease-out max-sm:line-clamp-1 ${
                on ? "text-ink-3/50" : "text-ink-3"
              }`}
            >
              {episode.overview}
            </span>
          )}

          {/* One line of facts, the episode number leading it. Tabular so the numbers
              hold a column down the list rather than shuffling row to row. */}
          <span className="flex flex-wrap items-center gap-x-2 font-mono text-[10.5px] text-ink-3/65">
            <span className="tabular-nums text-ink-3">
              E{String(episode.episode_number).padStart(2, "0")}
            </span>
            {air && (
              <>
                <Dot />
                <span className="tabular-nums">{air}</span>
              </>
            )}
            {episode.runtime ? (
              <>
                <Dot />
                <span className="tabular-nums">{runtime(episode.runtime)}</span>
              </>
            ) : null}
            {rating && (
              <>
                <Dot />
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <LuStar size={9} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                  {rating}
                </span>
              </>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}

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
}: {
  detail: ItemDetail;
  busy: boolean;
  run: (write: () => Promise<unknown>, after: () => void) => void;
  /** Fires after a season write lands, so the item (and its derived status) can catch up. */
  onWritten: () => void;
}) {
  // Open as many as you like, and they stay open — comparing two seasons is a normal
  // thing to want, and an accordion that shuts the last one is just a tab strip.
  const [open, setOpen] = useState<Set<number>>(new Set());
  const [loaded, setLoaded] = useState<Map<number, TmdbSeason>>(new Map());
  const inFlight = useRef<Set<number>>(new Set());

  /**
   * Ticking an episode is a write plus a reload of the whole item, which is far too slow
   * to be the thing that moves a checkbox. The click paints from here and the reload
   * confirms it; when fresh watches arrive these are dropped, because by then the server
   * is the better answer.
   */
  const [pending, setPending] = useState<Map<string, boolean>>(new Map());
  useEffect(() => setPending(new Map()), [detail.watches]);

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

  // Distinct episodes per season: a rewatch is one episode, not two.
  const seen = new Set<string>();
  for (const watch of detail.watches ?? []) {
    if (watch.season !== null && watch.episode !== null) seen.add(key(watch.season, watch.episode));
  }

  const isOn = (season: number, episode: number) =>
    pending.get(key(season, episode)) ?? seen.has(key(season, episode));

  const doneIn = (season: number, episodes: number) => {
    let count = 0;
    for (let episode = 1; episode <= episodes; episode++) if (isOn(season, episode)) count++;
    return count;
  };

  // Season 0 is specials: trackable, but it never blocks completion.
  const runs = seasons.filter((season) => season.season > 0);
  const totalEpisodes = runs.reduce((sum, season) => sum + season.episodes, 0);
  const doneEpisodes = runs.reduce(
    (sum, season) => sum + doneIn(season.season, season.episodes),
    0,
  );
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

  /** Paint every episode of a season at once, then let the bulk endpoint catch up. */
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

  // ponytail: one call per season, no bulk-of-bulk endpoint. Fine at TV-sized numbers.
  const markAll = () => {
    setPending((current) => {
      const draft = new Map(current);
      for (const season of unfinished) {
        for (let episode = 1; episode <= season.episodes; episode++) {
          draft.set(key(season.season, episode), true);
        }
      }
      return draft;
    });
    run(async () => {
      for (const season of unfinished) {
        await api.watch.season({ itemId: detail.id, season: season.season, watched: true });
      }
    }, onWritten);
  };

  return (
    <FilmSection
      title="Seasons"
      icon={<LuLayers size={14} strokeWidth={2} />}
      aside={
        unfinished.length > 0 && (
          <button type="button" disabled={busy} onClick={markAll} className={CHIP_BUTTON}>
            <LuCheck size={11} strokeWidth={2.4} aria-hidden="true" />
            Mark all
          </button>
        )
      }
    >
      {/* The run, whole, before it is broken into seasons. The count is set the way the
          score is on the take card — sans, tight, tabular — because it is the same kind
          of fact: a reading, not a label. */}
      <div className="mb-5">
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <span className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
            Episodes watched
          </span>
          <span className="flex items-baseline gap-1.5">
            <span className="text-[19px] leading-none font-semibold tracking-[-0.03em] tabular-nums text-ink">
              {doneEpisodes}
            </span>
            <span className="font-mono text-[11px] text-ink-3">/ {totalEpisodes}</span>
          </span>
        </div>

        <Strip
          seasons={seasons}
          filled={(season) =>
            season.episodes > 0 ? doneIn(season.season, season.episodes) / season.episodes : 0
          }
        />

        {/* The seasons line is only worth a line while it is still in progress. Sat
            under "32 / 32" it said the same thing a third time, after the number and the
            bar had both already said it. */}
        {doneSeasons < runs.length && (
          <p className="mt-2 font-mono text-[10.5px] text-ink-3">
            <span className="tabular-nums text-ink-2">{doneSeasons}</span> of {runs.length} seasons
            finished
          </p>
        )}
      </div>

      <ul>
        {seasons.map((season) => {
          const done = doneIn(season.season, season.episodes);
          const full = season.episodes > 0 && done >= season.episodes;
          const expanded = open.has(season.season);
          const label = season.season === 0 ? "Specials" : `Season ${season.season}`;
          const data = loaded.get(season.season);

          return (
            <li key={season.season} className="group/season border-t border-line-soft">
              <div className="flex items-center gap-3 py-2.5 max-sm:gap-2">
                {/* Opening a season and finishing one are different intentions, so they
                    are different targets — the row opens, the chip on the end commits. */}
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => toggleOpen(season.season)}
                  className="group/row flex min-w-0 flex-1 items-center gap-2.5 rounded-[5px] py-1 pr-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <LuChevronDown
                    size={13}
                    strokeWidth={2.2}
                    aria-hidden="true"
                    className={`flex-none text-ink-3 transition-transform duration-200 ease-out group-hover/row:text-ink-2 motion-reduce:transition-none ${
                      expanded ? "rotate-180" : "-rotate-90"
                    }`}
                  />

                  <span className="min-w-0">
                    <span
                      className={`block truncate text-[13.5px] font-medium tracking-[-0.01em] transition-colors duration-150 ease-out ${
                        full ? "text-ink" : "text-ink-2 group-hover/row:text-ink"
                      }`}
                    >
                      {label}
                    </span>
                    {/* What a season actually costs you, which no episode count says. */}
                    <span className="mt-0.5 block truncate font-mono text-[10.5px] text-ink-3">
                      {season.episodes} episodes
                      {season.minutes ? ` · ${runtime(season.minutes)}` : ""}
                    </span>
                  </span>
                </button>

                {/* Just the count. The strip at the top of the section already draws
                    every season's bar, side by side and to scale — a second bar per
                    row was the same picture again, smaller and out of scale with
                    itself. */}
                <span className="w-9 flex-none text-right font-mono text-[11px] tabular-nums text-ink-3">
                  {done}
                  <span className="text-ink-3/45">/{season.episodes}</span>
                </span>

                {/* Marking a whole season is the rare thing you do here, so it waits until
                    you are on the row — the same way an episode's own tick does. */}
                <button
                  type="button"
                  aria-pressed={full}
                  aria-label={`Mark ${label} ${full ? "unwatched" : "watched"}`}
                  disabled={busy}
                  onClick={() => markSeason(season.season, season.episodes, !full)}
                  className={`grid size-7 flex-none cursor-pointer place-items-center rounded-full outline-none transition-[color,background-color,opacity] duration-150 ease-out focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] disabled:cursor-default disabled:opacity-40 max-sm:opacity-100 ${
                    full
                      ? "text-ink-2 opacity-100 hover:bg-raised"
                      : "text-ink-3 opacity-0 group-hover/season:opacity-100 hover:bg-raised hover:text-ink"
                  }`}
                >
                  <LuCheck size={13} strokeWidth={2.6} aria-hidden="true" />
                </button>
              </div>

              {expanded && (
                <ul className="mb-2 space-y-0.5">
                  {!data
                    ? Array.from({ length: Math.min(season.episodes, 4) }, (_, index) => (
                        <li key={index} className="flex items-start gap-3.5 p-2">
                          <Bone className="aspect-16/9 w-24 flex-none rounded-[5px] max-sm:w-16" />
                          <span className="min-w-0 flex-1 pt-1">
                            <Bone className="h-3 w-44 max-w-[70%]" />
                            <Bone className="mt-2 h-2.5 w-full" />
                            <Bone className="mt-1.5 h-2.5 w-24" />
                          </span>
                        </li>
                      ))
                    : (data.episodes ?? []).map((episode, index) => (
                        <Episode
                          key={episode.id}
                          index={index}
                          episode={episode}
                          on={isOn(season.season, episode.episode_number)}
                          busy={busy}
                          onToggle={() =>
                            markEpisode(
                              season.season,
                              episode.episode_number,
                              !isOn(season.season, episode.episode_number),
                            )
                          }
                        />
                      ))}

                  {data && (data.episodes ?? []).length === 0 && (
                    <li className="p-2 font-mono text-[11px] text-ink-3">
                      No episode list for this season.
                    </li>
                  )}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </FilmSection>
  );
}
