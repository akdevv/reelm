import type { SearchResult } from "@reelm/shared";
import { Link } from "react-router";
import { LuChevronRight, LuCornerDownLeft, LuFilm, LuTv } from "react-icons/lu";

import Poster from "@/components/common/poster";
import Skeleton from "@/components/ui/skeleton";
import Spinner from "@/components/ui/spinner";
import { titlePath } from "@/lib/paths";

/** Five rows of the right shape, so the list does not appear out of an empty box. */
function SearchSkeleton() {
  return (
    <ul aria-busy="true" aria-label="Searching">
      {Array.from({ length: 5 }, (_, index) => (
        <li
          key={index}
          style={{ animationDelay: `${index * 60}ms` }}
          className="flex animate-pulse items-center gap-3 p-2"
        >
          <Skeleton className="aspect-2/3 w-10 flex-none rounded-[5px]" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        </li>
      ))}
    </ul>
  );
}

const MESSAGE = "px-4 py-9 text-center text-[13px]";

/** The poster and the two lines beside it, which every row has whether it is yours or not. */
function Face({ result, on, dim }: { result: SearchResult; on: boolean; dim: boolean }) {
  return (
    <>
      <Poster
        path={result.posterPath}
        title={result.title}
        size="w185"
        monogram="text-[13px]"
        className={`w-10 flex-none rounded-[5px] shadow-[0_1px_3px_rgba(0,0,0,0.28)] inset-ring-1 transition-[--tw-inset-ring-color] duration-100 ease-out ${
          on ? "inset-ring-ink/15" : "inset-ring-ink/8"
        } ${dim ? "opacity-55" : ""}`}
      />

      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-[14px] font-medium ${dim ? "text-ink-2" : "text-ink"}`}
        >
          {result.title}
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-3">
          {result.type === "show" ? (
            <LuTv size={12} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <LuFilm size={12} strokeWidth={2.2} aria-hidden="true" />
          )}
          {result.type === "show" ? "Series" : "Film"}
          {result.year && (
            <>
              <span aria-hidden="true" className="text-ink-3/50">
                ·
              </span>
              <span className="font-mono tabular-nums">{result.year}</span>
            </>
          )}
        </span>
      </span>
    </>
  );
}

/**
 * What TMDB came back with, and the four things that can happen instead of that: an
 * error, a field nobody has typed in yet, a search still running, and a search that
 * matched nothing.
 *
 * A title already in the archive is a fifth case. Adding it again was never a duplicate —
 * the server hands back the row you have — but it looked like a save that did nothing, so
 * the row says whose it is and goes to it instead.
 *
 * The list keeps its own cursor because it is keyboard-first — the dialog opens on ⌘K and
 * the whole flow should be reachable without the pointer ever moving.
 */
export default function SearchResults({
  results,
  query,
  searching,
  error,
  activeIndex,
  disabled,
  owned,
  onHover,
  onPick,
}: {
  results: SearchResult[];
  query: string;
  searching: boolean;
  error: string | null;
  activeIndex: number;
  /** A save is in flight; the row that started it says so rather than going dead. */
  disabled: boolean;
  /** `tmdbKey -> item id` for the titles already archived. */
  owned: Record<string, number>;
  onHover: (index: number) => void;
  onPick: (result: SearchResult) => void;
}) {
  if (error) return <p className={`${MESSAGE} text-danger`}>{error}</p>;
  if (!query && !searching) {
    return <p className={`${MESSAGE} text-ink-3`}>Type a title to search TMDB.</p>;
  }
  if (searching && results.length === 0) return <SearchSkeleton />;
  if (results.length === 0) {
    return <p className={`${MESSAGE} text-ink-2`}>Nothing matched “{query}”.</p>;
  }

  return (
    <ul className={searching ? "opacity-50 transition-opacity duration-150" : ""}>
      {results.map((result, index) => {
        const on = index === activeIndex;
        const mine = owned[result.tmdbKey];

        if (mine) {
          return (
            <li key={result.tmdbKey}>
              <Link
                to={titlePath(result.type, mine)}
                className="group flex w-full items-center gap-3 rounded-sm p-2 text-left outline-none transition-colors duration-100 ease-out hover:bg-raised/60 focus-visible:bg-raised/60"
              >
                <Face result={result} on={false} dim />

                <span className="ml-auto flex flex-none items-center gap-1 rounded-[6px] border border-line-soft px-2 py-1 font-mono text-[10.5px] whitespace-nowrap text-ink-3 transition-colors duration-100 ease-out group-hover:border-line group-hover:text-ink-2">
                  In your archive
                  <LuChevronRight size={12} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        }

        return (
          <li key={result.tmdbKey}>
            <button
              type="button"
              disabled={disabled}
              onMouseMove={() => !on && onHover(index)}
              onClick={() => onPick(result)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-sm p-2 text-left outline-none transition-colors duration-100 ease-out disabled:opacity-60 ${
                on ? "bg-raised" : ""
              }`}
            >
              <Face result={result} on={on} dim={false} />

              <span
                className={`ml-auto flex flex-none items-center gap-1.5 rounded-[6px] bg-accent-wash px-2 py-1 text-[11px] font-medium tracking-[-0.01em] text-accent-text transition-opacity duration-100 ease-out inset-ring-1 inset-ring-accent/20 ${
                  on ? "opacity-100" : "opacity-0"
                }`}
              >
                {disabled ? (
                  <>
                    <Spinner className="size-3 border-accent-ink/30 border-t-accent-ink" />
                    Adding
                  </>
                ) : (
                  <>
                    Add
                    <LuCornerDownLeft
                      size={13}
                      strokeWidth={2}
                      aria-hidden="true"
                      className="opacity-70"
                    />
                  </>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
