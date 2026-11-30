import { Link, NavLink, useLocation, useNavigate } from "react-router";
import type { ReactNode } from "react";
import {
  LuChartColumn,
  LuHouse,
  LuLibrary,
  LuListVideo,
  LuSettings,
  LuTv,
  LuUser,
  LuUsers,
} from "react-icons/lu";

import Logo from "@/components/layout/logo";
import ThemeToggle from "@/components/layout/theme-toggle";
import Popover from "@/components/ui/popover";
import { Button, MenuItem } from "@/components/ui";
import { api } from "@/lib/api";
import { initials } from "@/lib/initials";
import { FRIENDS_PATH, listsPath, profilePath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/use-session";

/** `wide`: only in the top bar. Five tabs is what a phone's bottom bar holds comfortably. */
const LINKS: { to: string; label: string; end: boolean; icon: ReactNode; wide?: boolean }[] = [
  { to: "/", label: "Home", end: true, icon: <LuHouse size={19} /> },
  { to: "/archive", label: "Archive", end: false, icon: <LuLibrary size={19} /> },
  { to: "/watching", label: "Watching", end: false, icon: <LuTv size={19} />, wide: true },
  { to: listsPath(), label: "Lists", end: false, icon: <LuListVideo size={19} /> },
  { to: "/stats", label: "Stats", end: false, icon: <LuChartColumn size={19} /> },
  { to: FRIENDS_PATH, label: "Friends", end: false, icon: <LuUsers size={19} /> },
];

/**
 * A link you can hit, a rule under the one you are on.
 *
 * Colour alone carried the current page, which is a single signal and the weakest one on
 * a page that spends accent on chart leaders too. The rule is drawn rather than moved —
 * a marker that slides between links needs the whole measuring apparatus the tab strip
 * has, and here it would slide roughly one time per page load.
 *
 * The hover surface doubles as the target: bare text in a 56px bar gives the pointer a
 * 13px line to find, and a thumb rather less than that.
 */
const navLink = ({ isActive }: { isActive: boolean }) =>
  [
    "relative rounded-sm px-2.5 py-1.5 text-[13px] outline-none",
    "transition-[color,background-color,transform] duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none",
    "after:pointer-events-none after:absolute after:inset-x-2.5 after:-bottom-px after:h-px after:origin-left after:rounded-full after:bg-accent after:transition-transform after:duration-200 after:ease-out after:content-['']",
    "focus-visible:ring-2 focus-visible:ring-accent/50",
    isActive
      ? "text-accent-text after:scale-x-100"
      : "text-ink-2 after:scale-x-0 hover:bg-raised/50 hover:text-ink",
  ].join(" ");

export default function Navbar() {
  const { user, loading } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Otherwise a request only exists once you happen to open the page. One call, on the
  // session you already have — not a poll, and not a second endpoint to keep in step.
  const { data: friends } = useApi(
    (signal) => (user ? api.friends.list(signal) : Promise.resolve(null)),
    [user?.id, pathname],
  );
  const waiting = friends?.incoming.length ?? 0;

  return (
    <>
      <header className="sticky top-3 z-40 mb-5 flex h-14 items-center rounded-md border border-line-soft bg-surface/94 px-4 backdrop-blur-2xl sm:mb-12 sm:px-5 lg:-mx-6">
        <NavLink
          to="/"
          className="group flex flex-none items-center gap-2.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <Logo className="h-4.75 w-7.75 flex-none text-accent transition-transform duration-200 ease-out group-hover:rotate-[-4deg] motion-reduce:transition-none" />
          <span
            className={`font-wordmark text-[25px] leading-none text-ink transition-opacity duration-150 ease-out group-hover:opacity-80 ${
              // On a phone the links live in the tab bar, so the name has the room. From
              // sm up they share this bar, and the mark alone carries the brand.
              user ? "inline sm:hidden lg:inline" : "inline"
            }`}
          >
            Reelm<span className="text-accent-text">.</span>
          </span>
        </NavLink>

        {user && (
          <>
            <span
              aria-hidden="true"
              className="mx-5 hidden h-6 w-px flex-none bg-line-soft sm:block"
            />

            {/* The negative margin pays back the links' own padding, so the row still starts
              where it did against the divider. */}
            <nav aria-label="Main" className="-ml-2.5 hidden items-center gap-0.5 sm:flex">
              {LINKS.map(({ to, label, end }) => (
                <NavLink key={to} to={to} end={end} className={navLink}>
                  {label}
                  {to === FRIENDS_PATH && waiting > 0 && (
                    <span
                      aria-label={`${waiting} waiting on you`}
                      className="ml-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] leading-4 text-accent-ink tabular-nums"
                    >
                      {waiting}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </>
        )}

        <ThemeToggle />

        {/* Nothing while the session is still unknown: a Sign in button that turns into an
          avatar a moment later reads as the bar changing its mind. */}
        {!loading &&
          (user ? (
            <Popover
              label="Your account"
              trigger={<Avatar user={user} />}
              triggerClassName="ml-2 flex-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              className="w-52 p-1.5"
            >
              <p className="truncate px-2 pt-1 pb-2 text-[13px] text-ink">
                {user.name ?? user.handle}
                <span className="block truncate font-mono text-[11px] text-ink-3">
                  @{user.handle}
                </span>
              </p>

              <hr className="mx-1 mb-1.5 border-line-soft" />

              {/* navigate, not href: a menu row shouldn't reload the app to move one route. */}
              <MenuItem
                icon={<LuUser size={14} />}
                onClick={() => void navigate(profilePath(user.handle))}
              >
                Profile
              </MenuItem>

              {/* Logging out moved to Settings with the rest of the account. A menu that
                offers it beside Profile invites the mis-click. */}
              <MenuItem icon={<LuSettings size={14} />} onClick={() => void navigate("/settings")}>
                Settings
              </MenuItem>
            </Popover>
          ) : (
            /* The page, not the OAuth hop: a bar button that leaves for a provider before the
             visitor has read anything is a redirect, not a choice. */
            <Button asChild size="sm" className="ml-2">
              <Link to="/login">Sign in</Link>
            </Button>
          ))}
      </header>

      {/* Outside the header: its backdrop-filter makes it the containing block for
          anything fixed inside it, which would pin the tab bar to the header, not the screen. */}
      {user && <TabBar waiting={waiting} />}
    </>
  );
}

/**
 * The links, on a phone. Five words and a logo never fitted a 390px bar — every page
 * scrolled sideways by 49px — and shrinking them until they did would have made five
 * targets nobody can hit. At the bottom they are under the thumb, and the top bar keeps
 * only what you reach for rarely.
 */
function TabBar({ waiting }: { waiting: number }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-surface/94 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl sm:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {LINKS.filter((link) => !link.wide).map(({ to, label, end, icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  "relative flex h-15 flex-col items-center justify-center gap-1 text-[10.5px] outline-none",
                  "transition-[color,transform] duration-150 ease-out active:scale-[0.94] motion-reduce:transition-none",
                  "focus-visible:bg-raised/60",
                  isActive ? "text-accent-text" : "text-ink-3 hover:text-ink",
                ].join(" ")
              }
            >
              {({ isActive }) => (
                <>
                  {/* A rule over the current tab, the same signal the top bar draws under it. */}
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-5 top-0 h-0.5 rounded-b-full bg-accent transition-transform duration-200 ease-out ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                  <span className="relative" aria-hidden="true">
                    {icon}
                    {to === FRIENDS_PATH && waiting > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9.5px] leading-4 text-accent-ink tabular-nums">
                        {waiting}
                      </span>
                    )}
                  </span>
                  <span>
                    {label}
                    {to === FRIENDS_PATH && waiting > 0 && (
                      <span className="sr-only">, {waiting} waiting on you</span>
                    )}
                  </span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** GitHub's picture, or the two letters that stand in when it fails to load. */
function Avatar({
  user,
}: {
  user: { handle: string; name: string | null; avatarUrl: string | null };
}) {
  const label = user.name ?? user.handle;

  return user.avatarUrl ? (
    <img
      src={user.avatarUrl}
      alt=""
      width={32}
      height={32}
      className="size-8 rounded-full border border-line-soft object-cover transition-[border-color] duration-150 ease-out group-open:border-line hover:border-line"
    />
  ) : (
    <span className="grid size-8 place-items-center rounded-full border border-line-soft bg-raised text-[11px] font-medium text-ink-2 transition-colors duration-150 ease-out group-open:border-line group-open:text-ink hover:border-line hover:text-ink">
      {initials(label)}
    </span>
  );
}
