import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { LuChartColumn, LuHouse, LuLibrary, LuSettings, LuUser, LuUsers } from "react-icons/lu";

import Logo from "@/components/layout/logo";
import ThemeToggle from "@/components/layout/theme-toggle";
import Popover from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { MenuItem } from "@/components/ui/menu";
import { api } from "@/lib/api";
import Avatar from "@/components/common/avatar";
import { FRIENDS_PATH, profilePath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/use-session";

/** Four places. Lists and Watching hang off Home, so Home stays lit on them. */
const LINKS: { to: string; label: string; icon: ReactNode; under: string[] }[] = [
  { to: "/", label: "Home", icon: <LuHouse size={19} />, under: ["/watching", "/lists"] },
  { to: "/archive", label: "Archive", icon: <LuLibrary size={19} />, under: [] },
  { to: "/stats", label: "Stats", icon: <LuChartColumn size={19} />, under: [] },
  { to: FRIENDS_PATH, label: "Friends", icon: <LuUsers size={19} />, under: [] },
];

/** Exact for Home, by prefix for the rest, plus the pages that hang off each. */
const isOn = (pathname: string, { to, under }: (typeof LINKS)[number]) =>
  (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`)) ||
  under.some((path) => pathname === path || pathname.startsWith(`${path}/`));

/** A nav link with an underline on the current page. */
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

/** Within this distance of the top, the bar always shows. */
const TOP_ZONE = 96;
/** Downward travel before it hides. */
const HIDE_AFTER = 56;
/** Upward travel before it returns. */
const SHOW_AFTER = 18;

/**
 * Hides the top bar while scrolling down, shows it when scrolling up. Counts distance in
 * one direction, so jitter and iOS bounce don't make it flicker. Shows again on each new
 * page.
 */
function useHideOnScroll(pathname: string) {
  // The page it was hidden on: navigating away brings it back.
  const [hiddenOn, setHiddenOn] = useState<string | null>(null);

  useEffect(() => {
    let last = Math.max(0, window.scrollY);
    let travel = 0;
    let frame = 0;

    const read = () => {
      frame = 0;
      // Negative while iOS rubber-bands past the top.
      const y = Math.max(0, window.scrollY);
      const step = y - last;
      last = y;

      if (y < TOP_ZONE) {
        travel = 0;
        setHiddenOn(null);
        return;
      }
      if (!step) return;
      // A change of direction restarts the count.
      travel = Math.sign(step) === Math.sign(travel) ? travel + step : step;
      if (travel > HIDE_AFTER) setHiddenOn(window.location.pathname);
      else if (travel < -SHOW_AFTER) setHiddenOn(null);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return hiddenOn === pathname;
}

export default function Navbar() {
  const { user, loading } = useSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const hidden = useHideOnScroll(pathname);

  // Load friend requests once, so the badge shows without opening the page.
  const { data: friends } = useApi(
    (signal) => (user ? api.friends.list(signal) : Promise.resolve(null)),
    [user?.id, pathname],
  );
  const waiting = friends?.incoming.length ?? 0;

  return (
    <>
      <header
        // Hides slowly, returns fast. Stays out while it has focus or the menu is open.
        // Hidden on phones when signed in: the tab bar replaces it.
        className={`sticky top-3 z-40 mb-5 flex h-14 ${user ? "max-sm:hidden" : ""} items-center rounded-md border border-line-soft bg-surface/94 px-4 backdrop-blur-2xl transition-[translate,opacity,scale] will-change-transform has-focus-visible:pointer-events-auto has-focus-visible:translate-y-0 has-focus-visible:scale-100 has-focus-visible:opacity-100 has-[details[open]]:pointer-events-auto has-[details[open]]:translate-y-0 has-[details[open]]:scale-100 has-[details[open]]:opacity-100 sm:mb-12 sm:px-5 lg:-mx-6 motion-reduce:transition-none ${
          hidden
            ? "pointer-events-none -translate-y-[calc(100%+1.5rem)] scale-[0.98] opacity-0 delay-150 duration-550 ease-[cubic-bezier(0.55,0,0.35,1)]"
            : "translate-y-0 scale-100 opacity-100 delay-50 duration-380 ease-[var(--ease-out)]"
        }`}
      >
        <NavLink
          to="/"
          className="group flex flex-none items-center gap-2.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <Logo className="h-4.75 w-7.75 flex-none text-accent transition-transform duration-200 ease-out group-hover:rotate-[-4deg] motion-reduce:transition-none" />
          <span
            className={`font-wordmark text-[25px] leading-none text-ink transition-opacity duration-150 ease-out group-hover:opacity-80 ${"inline"}`}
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

            <nav aria-label="Main" className="-ml-2.5 hidden items-center gap-0.5 sm:flex">
              {LINKS.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={isOn(pathname, link) ? "page" : undefined}
                  className={navLink({ isActive: isOn(pathname, link) })}
                >
                  {link.label}
                  {link.to === FRIENDS_PATH && waiting > 0 && (
                    <span
                      aria-label={`${waiting} waiting on you`}
                      className="ml-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] leading-4 text-accent-ink tabular-nums"
                    >
                      {waiting}
                    </span>
                  )}
                </Link>
              ))}
            </nav>
          </>
        )}

        <ThemeToggle />

        {/* Nothing until the session is known, so the bar doesn't change its mind. */}
        {!loading &&
          (user ? (
            <Popover
              label="Your account"
              trigger={
                <Avatar
                  handle={user.handle}
                  src={user.avatarUrl}
                  size={32}
                  className="shadow-none transition-[box-shadow] duration-150 ease-out group-open:ring-line hover:ring-line"
                />
              }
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

              {/* navigate, not href, so the app doesn't reload. */}
              <MenuItem
                icon={<LuUser size={14} />}
                onClick={() => void navigate(profilePath(user.handle))}
              >
                Profile
              </MenuItem>

              <MenuItem icon={<LuSettings size={14} />} onClick={() => void navigate("/settings")}>
                Settings
              </MenuItem>
            </Popover>
          ) : (
            <Button asChild size="sm" className="ml-2">
              <Link to="/login">Sign in</Link>
            </Button>
          ))}
      </header>

      {/* Outside the header: its backdrop-filter would pin fixed children to the header,
         not the screen. */}
      {user && (
        <TabBar
          waiting={waiting}
          pathname={pathname}
          handle={user.handle}
          avatar={user.avatarUrl}
        />
      )}
    </>
  );
}

/**
 * Phone tab bar: five icons in a floating bar. The highlight slides between tabs; the
 * page blurs and darkens underneath.
 */
function TabBar({
  waiting,
  pathname,
  handle,
  avatar,
}: {
  waiting: number;
  pathname: string;
  handle: string;
  avatar: string | null;
}) {
  // The fifth tab is your profile; Settings counts as part of it.
  const you = profilePath(handle);
  const onYou = pathname === you || pathname === "/settings";
  const found = LINKS.findIndex((link) => isOn(pathname, link));
  const current = onYou ? LINKS.length : found;

  // Portaled to body, so it stays pinned while a sheet scales the page.
  return createPortal(
    <>
      <EdgeFade />

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-[calc(0.875rem+env(safe-area-inset-bottom))] z-40 mx-auto w-fit animate-[rise_420ms_var(--ease-out)_backwards] rounded-md border border-line-soft bg-surface p-1.5 shadow-card sm:hidden"
      >
        <ul className="relative grid grid-cols-5">
          {/* The highlight. Hidden on pages that aren't a tab. */}
          <li
            aria-hidden="true"
            className={`pointer-events-none absolute inset-y-0 left-0 w-1/5 transition-[translate,opacity] duration-420 ease-drawer motion-reduce:transition-none ${
              current < 0 ? "opacity-0" : "opacity-100"
            }`}
            style={{ translate: `${Math.max(current, 0) * 100}% 0` }}
          >
            <span className="block h-full rounded-sm bg-accent/16" />
          </li>

          {LINKS.map((link) => {
            const active = isOn(pathname, link);
            const badge = link.to === FRIENDS_PATH && waiting > 0;
            return (
              <li key={link.to} className="relative">
                <Link
                  to={link.to}
                  aria-current={active ? "page" : undefined}
                  aria-label={badge ? `${link.label}, ${waiting} waiting on you` : link.label}
                  className={[
                    "flex h-11 w-14 items-center justify-center rounded-sm outline-none",
                    "transition-[color,scale] duration-200 ease-out active:scale-[0.9] motion-reduce:transition-none",
                    "focus-visible:ring-2 focus-visible:ring-accent/50",
                    active ? "text-accent-text" : "text-ink-3 hover:text-ink-2",
                  ].join(" ")}
                >
                  {/* Keyed on being active, so arriving replays the pop. */}
                  <span
                    key={String(active)}
                    aria-hidden="true"
                    className={`relative ${
                      active
                        ? "animate-[tab-pop_380ms_var(--ease-out)] motion-reduce:animate-none"
                        : ""
                    }`}
                  >
                    {link.icon}
                    {badge && (
                      <span className="absolute -top-1.5 -right-2.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9.5px] leading-4 text-accent-ink tabular-nums ring-2 ring-surface">
                        {waiting}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}

          <li className="relative">
            <Link
              to={you}
              aria-current={onYou ? "page" : undefined}
              aria-label="You"
              className="flex h-11 w-14 items-center justify-center rounded-sm outline-none transition-[scale] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.9] motion-reduce:transition-none"
            >
              <Avatar
                handle={handle}
                src={avatar}
                size={24}
                className={`shadow-none outline-offset-2 transition-[outline-color] duration-200 ${onYou ? "outline-2 outline-accent" : "outline-2 outline-transparent"}`}
              />
            </Link>
          </li>
        </ul>
      </nav>
    </>,
    document.body,
  );
}

/**
 * Three stacked blur layers, each stronger and lower, so the blur deepens toward the
 * edge.
 */
const FADE_LAYERS = [
  {
    blur: "backdrop-blur-[2px]",
    mask: "[mask-image:linear-gradient(to_bottom,transparent,black_35%)]",
  },
  {
    blur: "backdrop-blur-[6px]",
    mask: "[mask-image:linear-gradient(to_bottom,transparent_30%,black_65%)]",
  },
  {
    blur: "backdrop-blur-[12px]",
    mask: "[mask-image:linear-gradient(to_bottom,transparent_60%,black)]",
  },
];

function EdgeFade() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(7rem+env(safe-area-inset-bottom))] sm:hidden"
    >
      {FADE_LAYERS.map((layer) => (
        <div key={layer.blur} className={`absolute inset-0 ${layer.blur} ${layer.mask}`} />
      ))}
      <div className="absolute inset-0 bg-linear-to-b from-transparent via-canvas/55 to-canvas/90" />
    </div>
  );
}
