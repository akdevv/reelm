import type { ItemRow } from "@reelm/shared";

import { LuBookmark, LuThumbsDown, LuThumbsUp } from "react-icons/lu";

/** Watchlist outranks a verdict — nothing unwatched has an opinion attached yet. */
function Mark({ item }: { item: ItemRow }) {
  if (item.status === "watchlist")
    return (
      <LuBookmark
        size={12}
        fill="currentColor"
        strokeWidth={1.5}
        role="img"
        aria-label="On your watchlist"
        className="text-ink-3"
      />
    );
  if (item.liked === null) return null;
  return item.liked ? (
    <LuThumbsUp
      size={12}
      strokeWidth={2}
      role="img"
      aria-label="Liked"
      className="text-accent-text"
    />
  ) : (
    <LuThumbsDown
      size={12}
      strokeWidth={2}
      role="img"
      aria-label="Didn't like it"
      className="text-danger"
    />
  );
}

export default function CompactRow({ item, onOpen }: { item: ItemRow; onOpen: () => void }) {
  return (
    <li className="border-b border-line-soft">
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-center gap-3 px-2.5 py-2.5 text-left outline-none transition-colors duration-150 ease-out hover:bg-surface focus-visible:bg-surface"
      >
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-ink">
          {item.title}
        </span>
        <span className="hidden truncate font-mono text-[11px] text-ink-3 sm:block">
          {item.tags.map((value) => `#${value}`).join(" ")}
        </span>

        {/* Fixed widths from here on, so year, kind and score line up down the list. */}
        <span className="w-10 flex-none text-right font-mono text-[12px] text-ink-3">
          {item.year ?? "—"}
        </span>
        <span className="w-10 flex-none rounded-[4px] border border-line-soft py-0.5 text-center font-mono text-[11px] text-ink-3">
          {item.type === "show" ? "tv" : "film"}
        </span>
        <span className="grid w-3.5 flex-none place-items-center">
          <Mark item={item} />
        </span>
        <span className="w-5 flex-none text-right font-mono text-[12px] font-semibold tabular-nums text-accent-text">
          {item.score ?? ""}
        </span>
      </button>
    </li>
  );
}
