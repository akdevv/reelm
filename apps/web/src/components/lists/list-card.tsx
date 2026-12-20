import type { ListRow } from "@reelm/shared";
import { Link } from "react-router";
import { LuChevronRight, LuLock, LuUsers } from "react-icons/lu";

import Chocolates from "@/components/common/illustrations/chocolates";
import { posterUrl } from "@/lib/api";
import { cn } from "@/lib/cn";
import { since } from "@/lib/date";
import { listPath } from "@/lib/paths";

/**
 * How the covers split the square: 1 fills it, 2 halves, 3 a big one plus two stacked, 4
 * quarters.
 */
const CELLS: Record<number, string[]> = {
  1: ["col-span-2 row-span-2"],
  2: ["row-span-2", "row-span-2"],
  3: ["row-span-2", "", ""],
  4: ["", "", "", ""],
};

/** One list: covers, name, who can see it, how many titles, and when it last changed. */
export default function ListCard({
  list,
  mine,
  index = 0,
  compactMobile = false,
}: {
  list: ListRow;
  mine: boolean;
  index?: number;
  compactMobile?: boolean;
}) {
  const updated = since(list.updatedAt);

  return (
    <li
      className="animate-[rise_260ms_var(--ease-out)_backwards] border-b border-line-soft"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <Link
        to={listPath(list.id)}
        className={cn(
          "group -mx-3 flex items-center gap-5 rounded-sm px-3 py-3.5 outline-none transition-colors duration-150 ease-out hover:bg-raised/30 focus-visible:bg-raised/30 max-sm:gap-4",
          compactMobile && "max-sm:gap-3 max-sm:py-3",
        )}
      >
        <Mosaic list={list} compactMobile={compactMobile} />

        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block truncate font-display text-[23px] leading-tight text-ink transition-colors duration-150 ease-out group-hover:text-accent-text group-focus-visible:text-accent-text",
              compactMobile && "max-sm:text-[22px]",
            )}
          >
            {list.name}
          </span>

          <span
            className={cn(
              "mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5",
              compactMobile && "max-sm:mt-1.5 max-sm:flex-nowrap max-sm:gap-2",
            )}
          >
            {/* Yours show who can see it; someone else's show whether you can add. */}
            {(mine || list.open) && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-[5px] border border-line-soft bg-raised/50 py-0.5 pr-2 pl-1.5 text-[11px] leading-5 text-ink-2",
                  compactMobile &&
                    "max-sm:gap-1 max-sm:px-1.5 max-sm:text-[10px] max-sm:leading-4 max-sm:whitespace-nowrap",
                )}
              >
                {mine && list.visibility !== "friends" ? (
                  <LuLock size={11} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                ) : (
                  <LuUsers size={11} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                )}
                {mine ? scope(list, mine) : "You can add"}
              </span>
            )}

            <span
              className={cn(
                "flex items-center gap-2 font-mono text-[11px] leading-none text-ink-3",
                compactMobile && "max-sm:text-[10px]",
              )}
            >
              <span className="flex-none tabular-nums">
                {list.count} {list.count === 1 ? "title" : "titles"}
              </span>

              {updated && (
                // Rule and stamp hide together on phones.
                <span className="flex min-w-0 items-center gap-2 max-sm:hidden">
                  <Rule />
                  <span className="truncate">{updated}</span>
                </span>
              )}
            </span>
          </span>

          {list.note && (
            <span className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-ink-3 max-sm:line-clamp-1">
              {list.note}
            </span>
          )}
        </span>

        <LuChevronRight
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className={cn(
            "flex-none text-ink-3 opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none max-sm:hidden",
            compactMobile && "max-sm:block max-sm:opacity-100",
          )}
        />
      </Link>
    </li>
  );
}

/** The covers as square crops, not `Poster` (which is 2:3 with a monogram). */
function Mosaic({ list, compactMobile }: { list: ListRow; compactMobile: boolean }) {
  const covers = list.posters.filter(Boolean).slice(0, 4) as string[];
  const layout = CELLS[covers.length] ?? [];

  return (
    <span
      className={cn(
        "relative grid size-26 flex-none grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-[7px] transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none max-sm:size-22",
        compactMobile && "max-sm:size-16",
        covers.length
          ? "bg-line-soft shadow-card ring-1 ring-ink/10"
          : "border border-dashed border-line-soft",
        compactMobile && !covers.length && "max-sm:border-solid",
      )}
    >
      {covers.length ? (
        covers.map((path, position) => (
          <img
            key={`${path}-${position}`}
            src={posterUrl(path, "w185") ?? undefined}
            alt=""
            loading="lazy"
            decoding="async"
            className={`size-full bg-raised object-cover ${layout[position] ?? ""}`}
          />
        ))
      ) : (
        // An empty list uses the same box as the empty state.
        <span
          className={cn(
            "col-span-2 row-span-2 grid place-items-center bg-canvas",
            compactMobile && "max-sm:bg-raised",
          )}
        >
          <Chocolates compact className={cn("w-18 opacity-55", compactMobile && "max-sm:w-12")} />
        </span>
      )}
    </span>
  );
}

const Rule = () => <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />;

/** Who else can see it. Only shown for your own lists. */
const scope = (list: ListRow, mine: boolean) => {
  if (!mine) return `@${list.owner.handle}`;
  if (list.visibility !== "friends") return "Only you";
  return list.open ? "Friends can add" : "Friends can read";
};
