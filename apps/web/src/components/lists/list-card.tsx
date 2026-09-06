import type { ListRow } from "@reelm/shared";
import { Link } from "react-router";
import { LuChevronRight, LuLock, LuUsers } from "react-icons/lu";

import Chocolates from "@/components/common/illustrations/chocolates";
import { posterUrl } from "@/lib/api";
import { since } from "@/lib/date";
import { listPath } from "@/lib/paths";

/**
 * How the covers divide the square, by how many there are.
 *
 * One fills it; two split it down the middle; three give the newest the full left half
 * and stack the others beside it; four take a quarter each. Every case fills the tile, so
 * a list of one and a list of forty are the same object on the shelf.
 */
const CELLS: Record<number, string[]> = {
  1: ["col-span-2 row-span-2"],
  2: ["row-span-2", "row-span-2"],
  3: ["row-span-2", "", ""],
  4: ["", "", "", ""],
};

/**
 * One list: what is in it, what it is called, and the facts that decide whether you open
 * it — who else can get in, how much is there, and when it last moved.
 */
export default function ListCard({
  list,
  mine,
  index = 0,
}: {
  list: ListRow;
  mine: boolean;
  index?: number;
}) {
  const updated = since(list.updatedAt);

  return (
    <li
      className="animate-[rise_260ms_var(--ease-out)_backwards] border-b border-line-soft"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <Link
        to={listPath(list.id)}
        className="group -mx-3 flex items-center gap-5 rounded-sm px-3 py-3.5 outline-none transition-colors duration-150 ease-out hover:bg-raised/30 focus-visible:bg-raised/30 max-sm:gap-4"
      >
        <Mosaic list={list} />

        <span className="min-w-0 flex-1">
          {/* The display face: a list is a named thing, like the page it sits on. */}
          <span className="block truncate font-display text-[23px] leading-tight text-ink transition-colors duration-150 ease-out group-hover:text-accent-text group-focus-visible:text-accent-text">
            {list.name}
          </span>

          <span className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            {/* Who can get in is a different kind of fact from how many and how long ago,
                so it stops being a third clause in a run of grey mono and becomes a mark
                of its own. */}
            {/* On your own shelf, who can get in. On somebody else's, the header already
                names them, so the only fact left worth a mark is whether you can add. */}
            {(mine || list.open) && (
              <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-soft bg-raised/50 py-0.5 pr-2 pl-1.5 text-[11px] leading-5 text-ink-2">
                {mine && list.visibility !== "friends" ? (
                  <LuLock size={11} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                ) : (
                  <LuUsers size={11} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                )}
                {mine ? scope(list, mine) : "You can add"}
              </span>
            )}

            <span className="flex items-center gap-2 font-mono text-[11px] leading-none text-ink-3">
              <span className="flex-none tabular-nums">
                {list.count} {list.count === 1 ? "title" : "titles"}
              </span>

              {updated && (
                // Rule and stamp hide together: on a phone the rule alone was left dangling.
                <span className="flex min-w-0 items-center gap-2 max-sm:hidden">
                  <Rule />
                  {/* Which list is still alive — the one thing a shelf cannot show you. */}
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
          className="flex-none text-ink-3 opacity-0 transition-opacity duration-150 ease-out group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none max-sm:hidden"
        />
      </Link>
    </li>
  );
}

/**
 * The covers, quartered into one square. Not `Poster`: that object is a 2:3 sheet with a
 * monogram behind it, and these are square crops with nothing behind them.
 */
function Mosaic({ list }: { list: ListRow }) {
  const covers = list.posters.filter(Boolean).slice(0, 4) as string[];
  const layout = CELLS[covers.length] ?? [];

  return (
    <span
      className={`relative grid size-26 flex-none grid-cols-2 grid-rows-2 gap-px overflow-hidden rounded-[7px] transition-transform duration-200 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none max-sm:size-22 ${
        covers.length
          ? "bg-line-soft shadow-card ring-1 ring-ink/10"
          : "border border-dashed border-line-soft"
      }`}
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
        // An empty list should recede, not shout — and it gets the same box the empty
        // state does, so the joke reads at both sizes.
        <span className="col-span-2 row-span-2 grid place-items-center bg-canvas">
          <Chocolates compact className="w-18 opacity-55" />
        </span>
      )}
    </span>
  );
}

const Rule = () => <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />;

/** Who else can get in. Only ever asked about your own lists. */
const scope = (list: ListRow, mine: boolean) => {
  if (!mine) return `@${list.owner.handle}`;
  if (list.visibility !== "friends") return "Only you";
  return list.open ? "Friends can add" : "Friends can read";
};
