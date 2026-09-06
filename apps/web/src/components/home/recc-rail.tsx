import { Link } from "react-router";
import type { SearchResult } from "@reelm/shared";

import Poster from "@/components/common/poster";
import ScrollRail from "@/components/home/scroll-rail";
import Skeleton from "@/components/ui/skeleton";
import { discoverPath } from "@/lib/paths";

const CARD = "w-32 flex-none max-sm:w-26";

export function ReccRailSkeleton({ count = 6 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="flex gap-4 overflow-hidden">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className={CARD}>
          <Skeleton className="aspect-2/3 w-full rounded-sm" />
          <Skeleton className="mt-2.5 h-3 w-4/5" />
          <Skeleton className="mt-2 h-2.5 w-2/5" />
        </li>
      ))}
    </ul>
  );
}

/**
 * A shelf of titles that are not in your archive yet.
 *
 * It cannot reuse the archive's card, which links to a row that does not exist here — but
 * it is the same object otherwise, and it does the same thing a poster anywhere else in
 * the app does: it opens the title. `/discover/...` is that page without an archive row
 * behind it, and filing the thing is an action on the page rather than the cost of
 * looking at it.
 */
export default function ReccRail({ titles }: { titles: SearchResult[] }) {
  return (
    <ScrollRail>
      {titles.map((title, index) => (
        <li
          key={title.tmdbKey}
          className={`animate-[rise_260ms_var(--ease-out)_backwards] ${CARD}`}
          style={{ animationDelay: `${Math.min(index, 8) * 18}ms` }}
        >
          <Link
            to={discoverPath(title.type, title.tmdbKey.split(":")[1])}
            className="group flex w-full flex-col gap-2 text-left outline-none transition-transform duration-100 ease-out active:scale-[0.985]"
          >
            <Poster
              path={title.posterPath}
              title={title.title}
              label
              className="w-full rounded-sm border border-line-soft shadow-frame inset-ring-1 inset-ring-ink/6 transition-colors duration-300 ease-soft group-hover:border-line group-hover:[&_img]:scale-[1.03] group-focus-visible:ring-2 group-focus-visible:ring-accent/50 motion-reduce:transition-none motion-reduce:group-hover:[&_img]:scale-100"
            >
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-black/45 via-black/12 to-transparent"
              />
            </Poster>

            <span className="block">
              <span className="line-clamp-2 text-[12.5px] leading-[1.35] font-medium tracking-[-0.014em] wrap-break-word text-ink-2 transition-colors duration-300 ease-soft group-hover:text-ink">
                {title.title}
              </span>

              <span className="mt-1.5 flex items-center gap-1.5 font-mono text-[10.5px] leading-none">
                <span className="flex-none tabular-nums text-ink-2">{title.year ?? "—"}</span>
                <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />
                <span className="min-w-0 truncate text-ink-3">
                  {title.type === "show" ? "Series" : "Film"}
                </span>
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ScrollRail>
  );
}
