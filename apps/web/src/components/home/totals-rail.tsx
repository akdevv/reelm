import type { ProfileTotals } from "@reelm/shared";

import { fmt } from "@/components/stats/format";
import Rail, { Cell } from "@/components/stats/rail";
import Skeleton from "@/components/ui/skeleton";
import { plural } from "@/lib/plural";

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
export default function TotalsRail({
  totals,
  loading,
}: {
  totals: ProfileTotals | null;
  loading: boolean;
}) {
  if (loading && !totals) {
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

  if (!totals) return null;

  return (
    <Rail>
      <Cell
        label="hours"
        value={hours(totals.minutes).toLocaleString()}
        sub={fmt(totals.minutes)}
      />
      <Cell
        label="titles"
        value={totals.items.toLocaleString()}
        sub={`${plural(totals.films, "film")} · ${plural(totals.shows, "show")}`}
      />
      <Cell
        label="episodes"
        value={totals.episodes.toLocaleString()}
        sub={totals.shows > 0 ? `across ${plural(totals.shows, "show")}` : undefined}
      />
    </Rail>
  );
}
