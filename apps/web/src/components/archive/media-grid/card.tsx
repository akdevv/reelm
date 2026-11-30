import { Link } from "react-router";
import type { ItemRow } from "@reelm/shared";
import { LuBookmark, LuThumbsDown, LuThumbsUp } from "react-icons/lu";
import { itemPath } from "@/lib/paths";
import Poster from "@/components/common/poster";
import { runtime } from "@/lib/item";
import { plural } from "@/lib/plural";

const formatLength = (item: ItemRow) => {
  if (item.type === "show") {
    if (item.seasons) return `${item.seasons} season${item.seasons === 1 ? "" : "s"}`;
    return item.episodes ? plural(item.episodes, "episode") : null;
  }
  return item.runtime ? runtime(item.runtime) : null;
};

type CardProps = {
  item: ItemRow;
  index?: number;
  /**
   * The same card at shelf size. The home page's rails want this object — a poster you
   * can read your own verdict off — not a second, thinner one that drifts from it; only
   * the type and the badges come down, and every other decision is shared.
   */
  compact?: boolean;
  /** Width and flex behaviour belong to whatever is laying the cards out. */
  className?: string;
  /** Whose archive this card is in — carried into the link so the page opens as theirs. */
  user?: string;
  /**
   * A line under the card, outside the link. The friends shelf names whose title it is;
   * nothing else has needed one, and the archive's own grid must not grow a caption slot
   * by accident, so it is undefined everywhere else.
   */
  caption?: React.ReactNode;
};

/** A real link, so cmd-click, middle-click and "open in new tab" all do what they promise. */
export default function Card({
  item,
  index = 0,
  compact = false,
  className = "",
  user,
  caption,
}: CardProps) {
  const length = formatLength(item);

  return (
    <li
      className={`animate-[rise_260ms_var(--ease-out)_backwards] ${className}`}
      style={{ animationDelay: `${Math.min(index, 8) * 18}ms` }}
    >
      <Link
        to={itemPath(item, user)}
        className={`group flex w-full flex-col text-left outline-none transition-transform duration-100 ease-out active:scale-[0.985] ${compact ? "gap-2" : "gap-2.5"}`}
      >
        <Poster
          path={item.posterPath}
          title={item.title}
          label
          className="w-full rounded-sm border border-line-soft shadow-frame inset-ring-1 inset-ring-ink/6 transition-colors duration-300 ease-soft group-hover:border-line group-hover:[&_img]:scale-[1.03] group-focus-visible:ring-2 group-focus-visible:ring-accent/50 motion-reduce:transition-none motion-reduce:group-hover:[&_img]:scale-100"
        >
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/45 via-black/12 to-transparent"
          />

          {item.status === "watchlist" && (
            <span
              role="img"
              aria-label="On your watchlist"
              className={`absolute grid place-items-center rounded-sm bg-media-fill text-media-accent ring-1 ring-media-ink/12 backdrop-blur-md ring-inset ${
                compact ? "top-1.5 right-1.5 size-6" : "top-2.5 right-2.5 size-7"
              }`}
            >
              <LuBookmark
                size={compact ? 11 : 12}
                fill="currentColor"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </span>
          )}

          {(item.liked !== null || item.score !== null) && (
            <span
              className={`absolute flex items-center rounded-sm bg-media-fill ring-1 ring-media-ink/12 backdrop-blur-md ring-inset ${
                compact
                  ? "right-1.5 bottom-1.5 h-6 gap-1.5 pr-2 pl-1.5"
                  : "right-2.5 bottom-2.5 h-7 gap-2 pr-2.5 pl-2"
              }`}
            >
              {item.liked !== null &&
                (item.liked ? (
                  <LuThumbsUp
                    role="img"
                    aria-label="Liked"
                    size={compact ? 12 : 13}
                    strokeWidth={2.2}
                    className="flex-none text-media-accent"
                  />
                ) : (
                  <LuThumbsDown
                    role="img"
                    aria-label="Didn't like it"
                    size={compact ? 12 : 13}
                    strokeWidth={2.2}
                    className="flex-none text-media-danger"
                  />
                ))}

              {item.liked !== null && item.score !== null && (
                <span aria-hidden="true" className="h-3.5 w-px flex-none bg-media-ink/20" />
              )}

              {item.score !== null && (
                <span
                  role="img"
                  aria-label={`Rated ${item.score} out of 10`}
                  className={`font-mono leading-none font-semibold tracking-[-0.01em] tabular-nums text-media-ink ${
                    compact ? "text-[11px]" : "text-[12px]"
                  }`}
                >
                  {item.score}
                  <span className="text-media-ink/60">/10</span>
                </span>
              )}
            </span>
          )}
        </Poster>

        <span className="block">
          <span
            className={`line-clamp-2 leading-[1.35] font-medium tracking-[-0.014em] wrap-break-word text-ink-2 transition-colors duration-300 ease-soft group-hover:text-ink ${
              compact ? "text-[12.5px]" : "text-[13.5px]"
            }`}
          >
            {item.title}
          </span>

          <span
            className={`mt-1.5 flex items-center gap-1.5 font-mono leading-none ${
              compact ? "text-[10.5px]" : "text-[11px]"
            }`}
          >
            <span className="flex-none tabular-nums text-ink-2">{item.year ?? "—"}</span>

            {length && (
              <>
                <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />
                <span className="min-w-0 truncate text-ink-3">{length}</span>
              </>
            )}
          </span>
        </span>
      </Link>

      {caption}
    </li>
  );
}
