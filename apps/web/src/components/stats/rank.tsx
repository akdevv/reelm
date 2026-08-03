import { Link } from "react-router";
import { LuChevronRight } from "react-icons/lu";

import type { Ranked } from "@/components/stats/format";

/**
 * A ranked list that goes somewhere. Every row on this page names a title you own, so
 * every row is a link back to it — a chart you can only look at is a dead end.
 */
export default function Rank({
  rows,
  href,
  empty = "Nothing yet.",
}: {
  rows: Ranked[];
  href: (row: Ranked) => string;
  empty?: string;
}) {
  if (rows.length === 0) {
    return <p className="font-mono text-[10.5px] leading-relaxed text-ink-3">{empty}</p>;
  }

  return (
    <ol className="-mx-2">
      {rows.map((row, index) => (
        <li key={row.id}>
          <Link
            to={href(row)}
            // Taller on touch: a 38px row is a link you aim at, 44px is one you hit.
            className="group/rank flex items-baseline gap-3 rounded-[5px] border-t border-line-soft px-2 py-2.5 max-sm:py-3.5 outline-none transition-colors duration-150 ease-out first:border-t-0 hover:bg-raised/50 focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <span className="w-4 flex-none font-mono text-[10px] tabular-nums text-ink-3">
              {String(index + 1).padStart(2, "0")}
            </span>

            <span className="min-w-0 flex-1 truncate text-[13.5px] text-ink-2 transition-colors duration-150 ease-out group-hover/rank:text-ink">
              {row.title}
            </span>

            {row.year ? (
              <span className="flex-none font-mono text-[11px] tabular-nums text-ink-3 max-sm:hidden">
                {row.year}
              </span>
            ) : null}

            <span className="w-11 flex-none text-right font-mono text-[12px] tabular-nums text-accent-text">
              {row.value}
            </span>

            {/* Nothing else on these rows says they go anywhere. The chevron is faint
                until the row is under the cursor, and its width is held either way so
                the value column does not shift when it lights up. A chevron, not the
                arrow-out the film page uses — that one means "leaves the app". */}
            <LuChevronRight
              size={13}
              strokeWidth={2}
              aria-hidden="true"
              className="flex-none translate-y-px text-ink-3/45 transition-[color,transform] duration-150 ease-out group-hover/rank:translate-x-0.5 group-hover/rank:text-ink-2 motion-reduce:transition-none"
            />
          </Link>
        </li>
      ))}
    </ol>
  );
}
