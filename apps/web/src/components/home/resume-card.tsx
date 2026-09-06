import type { WatchingRow } from "@reelm/shared";
import { Link } from "react-router";
import { LuChevronRight } from "react-icons/lu";

import Poster from "@/components/common/poster";
import Skeleton from "@/components/ui/skeleton";
import { since } from "@/lib/date";
import { runtime } from "@/lib/item";
import { itemPath } from "@/lib/paths";

const GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-3";

/** "S2 E5". Padded so a row of them lines up, and short enough to read at a glance. */
const stamp = (season: number, episode: number) => `S${season} E${episode}`;

/**
 * What you are part-way through, and the one thing you came to the page for: which
 * episode is next.
 *
 * The card used to say "2 seasons · 2022", which is what the title is, not where you
 * are in it. The server now counts the episodes you have logged against the seasons TMDB
 * knows about, so this can say S2 E5, how many are left, and when you last watched one.
 */
export default function ResumeCards({
  items,
  loading,
}: {
  items: WatchingRow[];
  loading: boolean;
}) {
  if (loading && items.length === 0) {
    return (
      <div className={GRID}>
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="flex items-center gap-4 rounded-md border border-line-soft p-3.5"
          >
            <Skeleton className="aspect-2/3 w-14 flex-none rounded-sm" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="mt-3 h-1.5 w-full rounded-full" />
              <Skeleton className="mt-3 h-2.5 w-28" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className={GRID}>
      {items.map((item, index) => (
        <ResumeCard key={item.id} item={item} index={index} />
      ))}
    </div>
  );
}

function ResumeCard({ item, index }: { item: WatchingRow; index: number }) {
  const left = Math.max(item.total - item.watched, 0);
  const done = item.total > 0 ? Math.min(item.watched / item.total, 1) : 0;
  const last = since(item.lastAt);

  // A film in progress has no episodes to count, so it says what it is instead.
  const facts =
    item.total > 0
      ? [`${item.watched} of ${item.total}`, left > 0 ? `${left} left` : "all logged", last]
      : [item.runtime ? runtime(item.runtime) : null, item.year ? String(item.year) : null, last];

  return (
    <Link
      to={itemPath(item)}
      style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
      className="group flex animate-[rise_300ms_var(--ease-out)_backwards] items-center gap-4 rounded-md border border-line-soft bg-surface/40 p-3.5 outline-none transition-[border-color,background-color] duration-200 ease-out hover:border-line hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      <Poster
        path={item.posterPath}
        title={item.title}
        size="w185"
        monogram="text-[16px]"
        className="w-14 flex-none rounded-sm shadow-card ring-1 ring-ink/10"
      />

      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-ink transition-colors duration-200 ease-out group-hover:text-accent-text">
            {item.title}
          </span>

          {/* Where you are, in the corner a remote would put it. */}
          {item.next && (
            <span className="flex-none font-mono text-[12px] tracking-[-0.01em] text-accent-text tabular-nums">
              {stamp(item.next.season, item.next.episode)}
            </span>
          )}
        </span>

        {item.total > 0 && (
          <span
            aria-hidden="true"
            className="mt-2.5 block h-1 w-full overflow-hidden rounded-full bg-line"
          >
            <span
              className="block h-full rounded-full bg-accent transition-[width] duration-500 ease-soft motion-reduce:transition-none"
              style={{ width: `${Math.round(done * 100)}%` }}
            />
          </span>
        )}

        <span className="mt-2 flex items-center gap-2 font-mono text-[11px] leading-none text-ink-3">
          {facts.filter(Boolean).map((fact, position) => (
            <span key={fact} className="flex items-center gap-2">
              {position > 0 && (
                <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />
              )}
              <span className="truncate">{fact}</span>
            </span>
          ))}
        </span>
      </span>

      <LuChevronRight
        size={16}
        strokeWidth={2}
        aria-hidden="true"
        className="flex-none text-ink-3/45 transition-colors duration-150 ease-out group-hover:text-ink-3"
      />
    </Link>
  );
}
