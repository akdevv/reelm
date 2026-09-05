import { Link } from "react-router";
import type { ItemRow } from "@reelm/shared";
import { LuBookmark, LuCircleDashed, LuFilm, LuThumbsDown, LuThumbsUp, LuTv } from "react-icons/lu";

import { itemPath } from "@/lib/paths";

const MAX_VISIBLE_TAGS = 2;

type RowProps = {
  item: ItemRow;
  /** Whose archive this row is in — carried into the link so the page opens as theirs. */
  user?: string;
};

function VerdictMark({ item }: { item: ItemRow }) {
  if (item.liked === null)
    return (
      <LuCircleDashed size={12} strokeWidth={2} aria-hidden="true" className="text-ink-3/40" />
    );
  return item.liked ? (
    <LuThumbsUp
      size={13}
      strokeWidth={2.2}
      role="img"
      aria-label="Liked"
      className="text-accent-text"
    />
  ) : (
    <LuThumbsDown
      size={13}
      strokeWidth={2.2}
      role="img"
      aria-label="Didn't like it"
      className="text-danger"
    />
  );
}

export default function Row({ item, user }: RowProps) {
  return (
    <li className="border-b border-line-soft last:border-b-0">
      <Link
        to={itemPath(item, user)}
        className="group flex w-full items-center gap-4 px-3 py-3 text-left outline-none transition-colors duration-150 ease-soft hover:bg-surface focus-visible:bg-surface active:bg-raised"
      >
        <span className="grid size-4 flex-none place-items-center text-ink-3">
          {item.status === "watchlist" ? (
            <LuBookmark
              size={12}
              fill="currentColor"
              strokeWidth={1.6}
              role="img"
              aria-label="On your watchlist"
              className="text-accent-text/70"
            />
          ) : item.type === "show" ? (
            <LuTv size={13} strokeWidth={2} role="img" aria-label="Show" />
          ) : (
            <LuFilm size={13} strokeWidth={2} role="img" aria-label="Film" />
          )}
        </span>

        <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
          <span className="truncate text-[13.5px] font-medium tracking-[-0.014em] text-ink-2 transition-colors duration-150 ease-soft group-hover:text-ink">
            {item.title}
          </span>
          {item.year !== null && (
            <span className="flex-none font-mono text-[11px] tabular-nums text-ink-3">
              ({item.year})
            </span>
          )}
        </span>

        {item.tags.length > 0 && (
          <span className="hidden flex-none items-center gap-1 sm:flex">
            {item.tags.slice(0, MAX_VISIBLE_TAGS).map((tag) => (
              <span
                key={tag}
                className="max-w-24 truncate rounded-[5px] border border-line-soft bg-canvas px-1.5 py-0.5 font-mono text-[10px] leading-normal text-ink-3"
              >
                {tag}
              </span>
            ))}

            {item.tags.length > MAX_VISIBLE_TAGS && (
              <span className="font-mono text-[10px] tabular-nums text-ink-3/60">
                +{item.tags.length - MAX_VISIBLE_TAGS}
              </span>
            )}
          </span>
        )}

        <span className="flex flex-none items-center gap-1">
          <span className="grid w-3.5 place-items-center">
            <VerdictMark item={item} />
          </span>

          <span className="w-9 text-right font-mono text-[12px] font-semibold tracking-[-0.01em] tabular-nums text-ink">
            {item.score === null ? (
              <span aria-label="Not rated" role="img" className="font-normal text-ink-3/45">
                –<span className="text-ink-3/25">/10</span>
              </span>
            ) : (
              <>
                {item.score}
                <span className="text-ink/60">/10</span>
              </>
            )}
          </span>
        </span>
      </Link>
    </li>
  );
}
