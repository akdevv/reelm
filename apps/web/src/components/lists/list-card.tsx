import type { ListRow } from "@reelm/shared";
import { Link } from "react-router";
import { LuLock, LuUsers } from "react-icons/lu";

import Poster from "@/components/common/poster";
import { listPath } from "@/lib/paths";

/**
 * A list as a stack of what is in it. Four posters at most — the cover says what kind of
 * thing the list collects, and the count says how much of it there is.
 *
 * An empty list still draws its slot rather than collapsing, so a page of lists stays a
 * grid instead of a ragged column.
 */
export default function ListCard({ list, mine }: { list: ListRow; mine: boolean }) {
  const posters = list.posters.slice(0, 4);

  return (
    <Link
      to={listPath(list.id)}
      className="group flex flex-col rounded-md border border-line-soft p-3 outline-none transition-[border-color,background-color] duration-150 ease-out hover:border-line hover:bg-raised/30 focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      <div className="flex gap-1.5">
        {posters.length ? (
          posters.map((path, index) => (
            <Poster
              key={`${path}-${index}`}
              path={path}
              title={list.name}
              size="w185"
              monogram="text-[15px]"
              className="min-w-0 flex-1 rounded-[5px] ring-1 ring-ink/8"
            />
          ))
        ) : (
          <div className="flex aspect-2/3 w-full items-center justify-center rounded-[5px] border border-dashed border-line-soft text-[12px] text-ink-3">
            Nothing in it yet
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-ink">
          {list.name}
        </h3>
        <span className="flex-none font-mono text-[11px] text-ink-3 tabular-nums">
          {list.count}
        </span>
      </div>

      {list.note && <p className="mt-1 line-clamp-1 text-[12.5px] text-ink-3">{list.note}</p>}

      <p className="mt-2 flex items-center gap-1.5 font-mono text-[10.5px] tracking-[0.08em] text-ink-3 uppercase">
        {/* Whose it is comes first on somebody else's page; on yours it is always yours,
            so the scope is the only fact worth the room. */}
        {mine ? (
          list.visibility === "friends" ? (
            <>
              <LuUsers size={11} strokeWidth={2} aria-hidden="true" />
              {list.open ? "Friends can add" : "Friends"}
            </>
          ) : (
            <>
              <LuLock size={11} strokeWidth={2} aria-hidden="true" />
              Only me
            </>
          )
        ) : (
          `@${list.owner.handle}`
        )}
      </p>
    </Link>
  );
}
