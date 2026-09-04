import type { Stats } from "@reelm/shared";

import { fmt } from "@/components/stats/format";
import Rail, { Cell } from "@/components/stats/rail";
import Skeleton from "@/components/ui/skeleton";

const hours = (minutes: number) => Math.round(minutes / 60);

/**
 * The tally, at the foot of the front page: the reason the archive exists, not the reason
 * you opened it.
 *
 * Set as the stats page's own rail rather than a second, plainer version of it — ruled top
 * and bottom, hairlines between, numerals in the serif every statistic in this app is set
 * in. A statistic is a reading, and the two pages should not disagree about what one
 * looks like.
 */
export default function TotalsRail({ stats, loading }: { stats: Stats | null; loading: boolean }) {
  if (loading && !stats) {
    return (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] border-y border-line-soft max-sm:grid-cols-2">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="border-l border-line-soft px-5 py-4.5 first:border-l-0 first:pl-0"
          >
            <Skeleton className="h-2.5 w-14" />
            <Skeleton className="mt-3 h-6 w-16" />
            <Skeleton className="mt-3 h-2.5 w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <Rail>
      <Cell
        label="hours"
        value={hours(stats.minutes.total).toLocaleString()}
        sub={fmt(stats.minutes.total)}
      />
      <Cell
        label="titles"
        value={stats.counts.items.toLocaleString()}
        sub={`${stats.counts.films} films · ${stats.counts.shows} shows`}
      />
      <Cell
        label="episodes"
        value={stats.counts.episodes.toLocaleString()}
        sub={stats.counts.shows > 0 ? `across ${stats.counts.shows} shows` : undefined}
      />
    </Rail>
  );
}
