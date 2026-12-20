import { useRef, useState } from "react";
import { LuCalendarPlus, LuCheck, LuStar } from "react-icons/lu";

import { today } from "@/lib/day";

import FactRow from "@/components/common/fact-row";
import { runtime } from "@/lib/item";
import { shortDate, tmdbImage, type TmdbEpisode } from "@/lib/tmdb";

/**
 * The episode still, with the tick in its corner. Watched stills are dimmed so unwatched
 * ones stand out.
 */
function Still({ path, number, on }: { path: string | null; number: number; on: boolean }) {
  const src = tmdbImage(path, "w300");
  const [failed, setFailed] = useState(false);

  return (
    <span
      // Stretches to the row height, with a 16:9 minimum. Radius is the row's minus its
      // padding, so the corners match.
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

      {/* Frosted so it reads on any still, and never dimmed. */}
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

/** One episode: still, name and runtime. */
export default function EpisodeRow({
  episode,
  on,
  day,
  onDay,
  busy,
  readOnly = false,
  index,
  onToggle,
}: {
  episode: TmdbEpisode;
  on: boolean;
  /** When you watched it, if set. */
  day: string | null;
  onDay: (day: string | null) => void;
  busy: boolean;
  /** Someone else's episode: same look, not clickable. */
  readOnly?: boolean;
  index: number;
  onToggle: () => void;
}) {
  const air = shortDate(episode.air_date);
  const rating = episode.vote_average ? episode.vote_average.toFixed(1) : null;

  return (
    <li
      style={{ animationDelay: `${Math.min(index, 12) * 20}ms` }}
      className="flex animate-[rise_260ms_var(--ease-out)_backwards] items-stretch"
    >
      <button
        type="button"
        aria-pressed={readOnly ? undefined : on}
        disabled={busy || readOnly}
        onClick={onToggle}
        className={`group/ep flex min-w-0 flex-1 gap-3.5 rounded-md p-2 text-left outline-none transition-colors duration-200 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 ${
          readOnly
            ? "cursor-default disabled:opacity-100"
            : "hover:bg-raised/50 disabled:opacity-60"
        }`}
      >
        <Still path={episode.still_path ?? null} number={episode.episode_number} on={on} />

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
              // Capped at a readable line length.
              className={`line-clamp-2 max-w-[68ch] text-[12.5px] leading-[1.55] transition-colors duration-200 ease-out max-sm:line-clamp-1 ${
                on ? "text-ink-3/50" : "text-ink-3"
              }`}
            >
              {episode.overview}
            </span>
          )}

          <FactRow
            className="font-mono text-[10.5px] text-ink-3/65"
            dotClassName="text-ink-3/30"
            facts={[
              <span className="tabular-nums text-ink-3">
                E{String(episode.episode_number).padStart(2, "0")}
              </span>,
              air ? <span className="tabular-nums">{air}</span> : null,
              episode.runtime ? (
                <span className="tabular-nums">{runtime(episode.runtime)}</span>
              ) : null,
              rating ? (
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <LuStar size={9} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                  {rating}
                </span>
              ) : null,
            ]}
          />
        </span>
      </button>

      {/* Outside the row, since the row is a button. Only ticked episodes can be dated. */}
      {on && (!readOnly || day) && (
        <DayStamp day={day} readOnly={readOnly} busy={busy} onDay={onDay} />
      )}
    </li>
  );
}

/** The watch date: a calendar icon until set, then the date. Uses the native picker. */
function DayStamp({
  day,
  readOnly,
  busy,
  onDay,
}: {
  day: string | null;
  readOnly: boolean;
  busy: boolean;
  onDay: (day: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const label = day
    ? new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : null;

  if (readOnly)
    return (
      <span className="flex w-16 flex-none items-center justify-end pr-2 font-mono text-[10.5px] text-ink-3">
        {label}
      </span>
    );

  return (
    <span className="relative flex w-16 flex-none items-center justify-end pr-1">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.showPicker?.()}
        aria-label={day ? `Watched ${label}. Change the date` : "Add the date you watched it"}
        title={day ? "Change the date" : "Add the date you watched it"}
        className={`flex h-8 items-center gap-1 rounded-sm px-2 font-mono text-[10.5px] outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-50 ${
          day ? "text-ink-2 hover:text-ink" : "text-ink-3/60 hover:text-ink"
        }`}
      >
        {day ? label : <LuCalendarPlus size={14} aria-hidden="true" />}
      </button>
      {/* Hidden input, there only for showPicker. */}
      <input
        ref={input}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={day ?? ""}
        max={today()}
        onChange={(event) => onDay(event.target.value || null)}
        className="pointer-events-none absolute right-0 bottom-0 size-px opacity-0"
      />
    </span>
  );
}
