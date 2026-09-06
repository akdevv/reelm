import type { ReactNode } from "react";
import { Link } from "react-router";
import { LuChevronRight } from "react-icons/lu";

import Avatar from "@/components/common/avatar";
import { fmt } from "@/components/stats/format";
import { api } from "@/lib/api";
import { profilePath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";

/**
 * Whose pages you are standing in, at the head of them.
 *
 * A bare handle read as a filter somebody had typed rather than as a person, so their
 * face and their name lead instead. The name is the way back to them — on a phone the
 * chip at the right is gone, and a page you cannot leave is worse than a plain heading.
 *
 * Beside the handle go facts, not a sentence: how much they have and how long it ran. A
 * line reading "their archive, open to you" explained what the nav and the toolbar had
 * already said, and left the bar looking like a heading nobody finished.
 *
 * The name and the numbers arrive on their own call, and nothing below waits on them: the
 * page renders with the handle it already has and fills in beside it.
 */
export default function OwnerBar({
  handle,
  facts,
}: {
  handle: string;
  /** Something truer to the page than their totals. `null` leaves the row bare. */
  facts?: ReactNode;
}) {
  const owner = useApi((signal) => api.users.get(handle, signal), [handle]);
  const person = owner.data;

  const totals = person?.totals;
  const shown =
    facts !== undefined
      ? facts
      : totals && (
          <>
            <span className="tabular-nums">{totals.items.toLocaleString()} titles</span>
            {totals.minutes > 0 && (
              <>
                <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />
                <span>{fmt(totals.minutes)}</span>
              </>
            )}
          </>
        );

  return (
    <header className="flex items-center gap-4 max-sm:gap-3">
      <Link
        to={profilePath(handle)}
        className="group flex min-w-0 flex-1 items-center gap-4 outline-none max-sm:gap-3"
      >
        <Avatar
          name={person?.name ?? null}
          handle={handle}
          src={person?.avatarUrl ?? null}
          size={44}
          className="transition-transform duration-150 ease-out group-hover:scale-[1.03] max-sm:size-10"
        />

        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[30px] leading-none text-ink transition-colors duration-150 ease-out group-hover:text-accent-text group-focus-visible:text-accent-text max-sm:text-[24px]">
            {person?.name ?? `@${handle}`}
            <span className="text-accent-text">.</span>
          </h1>

          <p className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="inline-flex items-center rounded-[5px] border border-line-soft bg-raised/50 px-2 py-0.5 font-mono text-[11px] leading-5 text-ink-2">
              @{handle}
            </span>

            {shown && (
              <span className="flex items-center gap-2.5 font-mono text-[11px] text-ink-3">
                {shown}
              </span>
            )}
          </p>
        </div>
      </Link>

      <Link
        to={profilePath(handle)}
        className="group inline-flex flex-none items-center gap-1.5 rounded-sm border border-line-soft bg-raised/40 py-1.5 pr-2 pl-3 text-[13px] text-ink-2 outline-none transition-[color,background-color,border-color] duration-150 ease-out hover:border-line hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 max-sm:sr-only"
      >
        Profile
        <LuChevronRight
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className="flex-none text-ink-3/60 transition-colors duration-150 ease-out group-hover:text-ink-3"
        />
      </Link>
    </header>
  );
}
