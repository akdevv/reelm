import { useRef, useState } from "react";
import { LuCalendarPlus, LuCheck, LuStar } from "react-icons/lu";

import { today } from "@/lib/day";

import FactRow from "@/components/common/fact-row";
import { runtime } from "@/lib/item";
import { shortDate, tmdbImage, type TmdbEpisode } from "@/lib/tmdb";

/**
 * The frame TMDB keeps for an episode, with the tick that marks it sat in its corner.
 *
 * The tick belongs on the still rather than out at the end of the row: it is a mark on the
 * thing, the way you would tick a listing, and out there it had a hundred pixels of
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
      // it is the row's own padding — a frame that kept its ratio left a gap under it that
      // read as a mistake. The floor is that ratio at this width, so a short episode still
      // gets a frame the right shape; the image crops to whatever it ends up.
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
  /** When you watched it, if you said. */
  day: string | null;
  onDay: (day: string | null) => void;
  busy: boolean;
  /**
   * Somebody else's episode. Dimmed would be wrong — nothing is pending, there is simply
   * nothing to press — so it keeps its own look and loses the pointer.
   */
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
              // Capped rather than run to the column's edge: past about seventy characters
              // the eye loses the line it is on coming back, and on a wide screen this was
              // running to well over a hundred.
              className={`line-clamp-2 max-w-[68ch] text-[12.5px] leading-[1.55] transition-colors duration-200 ease-out max-sm:line-clamp-1 ${
                on ? "text-ink-3/50" : "text-ink-3"
              }`}
            >
              {episode.overview}
            </span>
          )}

          {/* One line of facts, the episode number leading it. Tabular so the numbers hold
              a column down the list rather than shuffling row to row. */}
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

      {/* Beside the row, not in it: the row is one big button, and a control inside a
          button is not a control. Only a ticked episode has a watch to put a date on. */}
      {on && (!readOnly || day) && (
        <DayStamp day={day} readOnly={readOnly} busy={busy} onDay={onDay} />
      )}
    </li>
  );
}

/**
 * The day an episode was watched: a quiet calendar mark until you set one, then the
 * date itself. The native picker does the choosing — it is the one every phone already
 * knows how to drive.
 */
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
      {/* Invisible, under the button: there for its picker, which showPicker opens. */}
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
