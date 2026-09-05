import { Link } from "react-router";
import type { PublicUser } from "@reelm/shared";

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
    <li className="flex items-center gap-3.5 border-b border-line-soft py-3">
      <Link
        to={profilePath(person.handle)}
        className="group flex min-w-0 flex-1 items-center gap-3.5 outline-none"
      >
        <Avatar
          name={person.name}
          handle={person.handle}
          src={person.avatarUrl}
          size={40}
          className="transition-transform duration-150 ease-out group-hover:scale-[1.03]"
        />

        <span className="min-w-0">
          <span className="block truncate text-[14px] text-ink transition-colors duration-150 ease-out group-hover:text-accent-text group-focus-visible:text-accent-text">
            {person.name ?? person.handle}
          </span>
          <span className="block truncate font-mono text-[11.5px] text-ink-3">
            @{person.handle}
          </span>
        </span>
      </Link>

      {children}
    </li>
  );
}
