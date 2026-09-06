import { Link } from "react-router";
import type { PublicUser } from "@reelm/shared";
import { LuChevronRight } from "react-icons/lu";

import Avatar from "@/components/common/avatar";
import { profilePath } from "@/lib/paths";

/** One person, one line: who they are on the left, what you can do about it on the right. */
export default function PersonRow({
  person,
  children,
}: {
  person: PublicUser;
  children?: React.ReactNode;
}) {
  return (
    // The whole row lights on hover, so the name and the control read as one target.
    <li className="group/row relative -mx-2.5 flex items-center gap-3.5 rounded-sm border-b border-line-soft px-2.5 py-3 transition-colors duration-150 ease-out hover:bg-raised/25">
      <Link
        to={profilePath(person.handle)}
        className="group flex min-w-0 flex-1 items-center gap-3.5 outline-none after:absolute after:inset-0 after:rounded-sm"
      >
        <Avatar
          name={person.name}
          handle={person.handle}
          src={person.avatarUrl}
          size={40}
          className="transition-transform duration-150 ease-out group-hover:scale-[1.03]"
        />

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] text-ink transition-colors duration-150 ease-out group-hover:text-accent-text group-focus-visible:text-accent-text">
            {person.name ?? person.handle}
          </span>
          <span className="block truncate font-mono text-[11.5px] text-ink-3">
            @{person.handle}
          </span>
        </span>
      </Link>

      {/* Above the stretched link, or the control under it could not be pressed. */}
      {children && <span className="relative flex-none">{children}</span>}

      {/* Last thing in the row, so it lands on the row's own edge rather than the link's. */}
      <LuChevronRight
        size={15}
        strokeWidth={2}
        aria-hidden="true"
        className="relative flex-none text-ink-3/45 transition-colors duration-150 ease-out group-hover/row:text-ink-3 motion-reduce:transition-none"
      />
    </li>
  );
}
