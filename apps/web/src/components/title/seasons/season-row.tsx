import type { MetaSeason } from "@reelm/shared";
import { LuCheck, LuChevronDown } from "react-icons/lu";

import EpisodeRow from "@/components/title/seasons/episode-row";
import Skeleton from "@/components/ui/skeleton";
import { runtime } from "@/lib/item";
import type { TmdbSeason } from "@/lib/tmdb";

/** One season: a row that opens, a count, and the chip that finishes it. */
export default function SeasonRow({
  season,
  data,
  done,
  expanded,
  busy,
  readOnly = false,
  isOn,
  dayOf,
  onDay,
  onToggleOpen,
  onMarkSeason,
  onMarkEpisode,
}: {
  season: MetaSeason;
  /** TMDB's episode list, once the row has been opened and the fetch has landed. */
  data: TmdbSeason | undefined;
  done: number;
  expanded: boolean;
  busy: boolean;
  /** Somebody else's progress: readable, not tickable. */
  readOnly?: boolean;
  isOn: (episode: number) => boolean;
  dayOf: (episode: number) => string | null;
  onDay: (episode: number, day: string | null) => void;
  onToggleOpen: () => void;
  onMarkSeason: (next: boolean) => void;
  onMarkEpisode: (episode: number, next: boolean) => void;
}) {
  const full = season.episodes > 0 && done >= season.episodes;
  const label = season.season === 0 ? "Specials" : `Season ${season.season}`;

  return (
    <li className="group/season border-t border-line-soft">
      <div className="flex items-center gap-3 py-2.5 max-sm:gap-2">
        {/* Opening a season and finishing one are different intentions, so they are
            different targets — the row opens, the chip on the end commits. */}
        <button
          type="button"
          aria-expanded={expanded}
          onClick={onToggleOpen}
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

        {/* Just the count. The strip at the top of the section already draws every
            season's bar, side by side and to scale — a second bar per row was the same
            picture again, smaller and out of scale with itself. */}
        <span className="w-9 flex-none text-right font-mono text-[11px] tabular-nums text-ink-3">
          {done}
          <span className="text-ink-3/45">/{season.episodes}</span>
        </span>

        {/* Marking a whole season is the rare thing you do here, so it waits until you are
            on the row — the same way an episode's own tick does. */}
        {!readOnly && (
          <button
            type="button"
            aria-pressed={full}
            aria-label={`Mark ${label} ${full ? "unwatched" : "watched"}`}
            disabled={busy}
            onClick={() => onMarkSeason(!full)}
            className={`grid size-7 flex-none cursor-pointer place-items-center rounded-full outline-none transition-[color,background-color,opacity] duration-150 ease-out focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] disabled:cursor-default disabled:opacity-40 max-sm:opacity-100 ${
              full
                ? "text-ink-2 opacity-100 hover:bg-raised"
                : "text-ink-3 opacity-0 group-hover/season:opacity-100 hover:bg-raised hover:text-ink"
            }`}
          >
            <LuCheck size={13} strokeWidth={2.6} aria-hidden="true" />
          </button>
        )}
      </div>

      {expanded && (
        <ul className="mb-2 space-y-0.5">
          {!data
            ? Array.from({ length: Math.min(season.episodes, 4) }, (_, index) => (
                <li key={index} className="flex items-start gap-3.5 p-2">
                  <Skeleton className="aspect-16/9 w-24 flex-none rounded-[5px] max-sm:w-16" />
                  <span className="min-w-0 flex-1 pt-1">
                    <Skeleton className="h-3 w-44 max-w-[70%]" />
                    <Skeleton className="mt-2 h-2.5 w-full" />
                    <Skeleton className="mt-1.5 h-2.5 w-24" />
                  </span>
                </li>
              ))
            : (data.episodes ?? []).map((episode, index) => (
                <EpisodeRow
                  key={episode.id}
                  index={index}
                  episode={episode}
                  on={isOn(episode.episode_number)}
                  day={dayOf(episode.episode_number)}
                  onDay={(day) => onDay(episode.episode_number, day)}
                  busy={busy}
                  readOnly={readOnly}
                  onToggle={() =>
                    onMarkEpisode(episode.episode_number, !isOn(episode.episode_number))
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
}
