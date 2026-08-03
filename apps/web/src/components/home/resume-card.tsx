import type { ItemRow } from "@reelm/shared";
import { Link } from "react-router";

import { runtime } from "@/components/archive/item-facts";
import { itemPath } from "@/components/archive/item-path";
import Poster from "@/components/archive/poster";
import { Bone } from "@/components/film/skeletons";

/**
 * What you are part-way through, laid out as cards rather than a poster shelf.
 *
 * A shelf is right for a queue you browse; this is a list you act on, and it is short by
 * nature — most people are mid-way through one or two things. A single poster on a rail
 * built for twelve read as a layout that had failed to load, so these cards fill the row
 * they are given: one stretches the width, three sit three abreast.
 */
export default function ResumeCards({ items, loading }: { items: ItemRow[]; loading: boolean }) {
  if (loading && items.length === 0) {
    return (
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-3">
        {Array.from({ length: 2 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="flex items-center gap-3.5 rounded-md border border-line-soft p-3"
          >
            <Bone className="aspect-2/3 w-12 flex-none rounded-sm" />
            <div className="min-w-0 flex-1">
              <Bone className="h-3 w-2/3" />
              <Bone className="mt-2 h-2.5 w-20" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] gap-3">
      {items.map((item, index) => {
        const facts = [
          item.type === "show" && item.seasons
            ? `${item.seasons} season${item.seasons === 1 ? "" : "s"}`
            : item.runtime
              ? runtime(item.runtime)
              : null,
          item.year ? String(item.year) : null,
        ].filter(Boolean);

        return (
          <Link
            key={item.id}
            to={itemPath(item)}
            style={{ animationDelay: `${Math.min(index, 6) * 40}ms` }}
            className="group/resume flex animate-[rise_300ms_var(--ease-out)_backwards] items-center gap-3.5 rounded-md border border-line-soft bg-surface/40 p-3 outline-none transition-[border-color,background-color] duration-200 ease-out hover:border-line hover:bg-surface focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <Poster
              path={item.posterPath}
              title={item.title}
              size="w185"
              monogram="text-[15px]"
              className="w-12 flex-none rounded-sm ring-1 ring-ink/10"
            />

            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13.5px] font-medium tracking-[-0.01em] text-ink-2 transition-colors duration-200 ease-out group-hover/resume:text-ink">
                {item.title}
              </span>
              <span className="mt-1 block truncate font-mono text-[10.5px] text-ink-3">
                {facts.join("  ·  ")}
              </span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
