import type { CSSProperties } from "react";
import type { ItemRow } from "@reelm/shared";

import { LuBookmark, LuThumbsDown, LuThumbsUp } from "react-icons/lu";

import Poster from "@/components/archive/poster";

const runtime = (minutes: number) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ""}`.trim()
    : `${minutes}m`;

/**
 * The one difference between a film and a show: a film states its length, a show
 * its season count (episodes if the seasons never got counted). Neither says what
 * it is — the poster shape already did that.
 */
const length = (item: ItemRow) => {
  if (item.type === "show") {
    if (item.seasons) return `${item.seasons} season${item.seasons === 1 ? "" : "s"}`;
    return item.episodes ? `${item.episodes} episodes` : null;
  }
  return item.runtime ? runtime(item.runtime) : null;
};

export default function MediaCard({
  item,
  index = 0,
  onOpen,
}: {
  item: ItemRow;
  index?: number;
  onOpen: () => void;
}) {
  const meta = [item.year ?? "—", length(item)].filter(Boolean).join(" · ");

  return (
    <li
      /* Re-filtering happens dozens of times a session, so the entrance is kept
         short and the stagger caps early — a grid that takes 400ms to settle
         reads as a slow app, not a considered one. */
      className="animate-[rise_260ms_var(--ease-out)_backwards]"
      style={{ animationDelay: `${Math.min(index, 8) * 18}ms` } as CSSProperties}
    >
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full flex-col gap-2.5 text-left outline-none"
      >
        {/* The inset hairline is what reads as a printed edge rather than a bordered div. */}
        <Poster
          path={item.posterPath}
          title={item.title}
          label
          className="w-full rounded-sm border border-line-soft shadow-[0_1px_2px_rgba(0,0,0,0.35),inset_0_0_0_1px_rgba(255,255,255,0.05)] transition-[border-color,box-shadow,transform] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:border-line group-hover:shadow-card group-focus-visible:border-ink motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
        >
          {/* The only mark allowed on the artwork, and only when it means something. */}
          {item.status === "watchlist" && (
            <span
              role="img"
              aria-label="On your watchlist"
              className="absolute top-2 right-2 grid size-6 place-items-center rounded-[6px] bg-canvas/70 text-accent-text backdrop-blur-sm"
            >
              <LuBookmark size={11} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
            </span>
          )}
        </Poster>

        <span className="block">
          <span className="line-clamp-2 text-[13px] leading-[1.35] font-medium tracking-tight text-ink">
            {item.title}
          </span>

          {/* Length on the left, verdict on the right, sharing one baseline. */}
          <span className="mt-1 flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-ink-3">{meta}</span>

            {(item.liked !== null || item.score !== null) && (
              <span className="flex flex-none items-center gap-1">
                {item.liked !== null &&
                  (item.liked ? (
                    <LuThumbsUp
                      role="img"
                      aria-label="Liked"
                      size={11}
                      strokeWidth={2.1}
                      className="text-accent-text"
                    />
                  ) : (
                    <LuThumbsDown
                      role="img"
                      aria-label="Didn't like it"
                      size={11}
                      strokeWidth={2.1}
                      className="text-danger"
                    />
                  ))}
                {item.score !== null && (
                  <span
                    role="img"
                    aria-label={`Rated ${item.score} out of 10`}
                    className="font-mono text-[11px] font-medium tabular-nums text-ink-2"
                  >
                    {item.score}
                  </span>
                )}
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  );
}
