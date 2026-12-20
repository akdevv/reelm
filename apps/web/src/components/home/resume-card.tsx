import type { WatchingRow } from "@reelm/shared";
import { Link } from "react-router";
import { LuPlay } from "react-icons/lu";

import Poster from "@/components/common/poster";
import Skeleton from "@/components/ui/skeleton";
import { since } from "@/lib/date";
import { runtime } from "@/lib/item";
import { usePalette } from "@/lib/palette";
import { itemPath } from "@/lib/paths";

const GRID = "grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-3";

/** "S2 E5". */
const stamp = (season: number, episode: number) => `S${season} E${episode}`;

/** Shows in progress: next episode, how many are left, and when you last watched. */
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
  const colors = usePalette(item.posterPath);

  // A film in progress has no episodes, so it shows runtime and year instead.
  const facts =
    item.total > 0
      ? [left > 0 ? `${left} left` : "all logged", last]
      : [item.runtime ? runtime(item.runtime) : null, item.year ? String(item.year) : null, last];

  return (
    <Link
      to={itemPath(item)}
      style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
      className="group relative isolate flex animate-[rise_300ms_var(--ease-out)_backwards] items-center gap-4 overflow-hidden rounded-md border border-line-soft bg-surface/50 p-3 pr-4 max-sm:gap-3.5 max-sm:pr-3 outline-none transition-[border-color,background-color] duration-200 ease-out hover:border-line focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      {/* A faint wash of the poster's colour, so neighbouring cards look different. */}
      {colors && (
        <span
          aria-hidden="true"
          style={{
            background: `radial-gradient(70% 160% at 0% 50%, ${colors[2]}, transparent 75%), radial-gradient(50% 120% at 30% 0%, ${colors[0]}, transparent 80%)`,
          }}
          className="absolute inset-0 -z-10 animate-[fade-in_500ms_var(--ease-out)] opacity-35 transition-opacity duration-300 ease-out group-hover:opacity-55 light:opacity-20 light:group-hover:opacity-30"
        />
      )}

      <Poster
        path={item.posterPath}
        title={item.title}
        size="w185"
        monogram="text-[16px]"
        className="w-15 flex-none rounded-sm shadow-card ring-1 ring-ink/12 transition-[translate,rotate] duration-300 ease-soft group-hover:-translate-y-0.5 group-hover:-rotate-2 motion-reduce:transition-none"
      />

      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium tracking-[-0.01em] text-ink">
          {item.title}
        </span>

        <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] leading-none text-ink-3">
          {item.next && (
            <span className="flex-none text-accent-text tabular-nums">
              <span className="text-accent-text/65">Next </span>
              {stamp(item.next.season, item.next.episode)}
            </span>
          )}
          {facts.filter(Boolean).map((fact, position) => (
            <span key={fact} className="flex flex-none items-center gap-2">
              {(position > 0 || item.next) && (
                <span aria-hidden="true" className="text-ink-3/40">
                  ·
                </span>
              )}
              {fact}
            </span>
          ))}
        </span>

        {item.total > 0 && (
          <span className="mt-3 flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="block h-1 flex-1 overflow-hidden rounded-full bg-ink/10"
            >
              <span
                className="block h-full rounded-full bg-accent transition-[width] duration-500 ease-soft motion-reduce:transition-none"
                style={{ width: `${Math.round(done * 100)}%` }}
              />
            </span>
            <span className="flex-none font-mono text-[10.5px] text-ink-3 tabular-nums">
              {item.watched}/{item.total}
            </span>
          </span>
        )}
      </span>

      <span
        aria-hidden="true"
        className="grid size-9 flex-none place-items-center rounded-full border border-line max-sm:size-8 bg-canvas/40 text-ink-2 transition-[background-color,border-color,color,scale] duration-200 ease-out group-hover:scale-105 group-hover:border-accent group-hover:bg-accent group-hover:text-accent-ink motion-reduce:transition-none"
      >
        <LuPlay size={14} strokeWidth={2.2} className="translate-x-px" />
      </span>
    </Link>
  );
}
