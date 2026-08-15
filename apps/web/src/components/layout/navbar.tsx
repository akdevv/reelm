import { NavLink } from "react-router";

import Logo from "@/components/layout/logo";
import ThemeToggle from "@/components/layout/theme-toggle";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/archive", label: "Archive", end: false },
  { to: "/stats", label: "Stats", end: false },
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
  return (
    <header className="sticky top-3 z-40 mb-5 flex h-14 items-center rounded-md border border-line-soft bg-surface/80 px-4 backdrop-blur-xl sm:mb-12 sm:px-5 lg:-mx-6">
      <NavLink
        to="/"
        className="group flex flex-none items-center gap-2.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        <Logo className="h-4.75 w-7.75 flex-none text-accent transition-transform duration-200 ease-out group-hover:rotate-[-4deg] motion-reduce:transition-none" />
        <span className="hidden font-wordmark text-[25px] leading-none text-ink transition-opacity duration-150 ease-out group-hover:opacity-80 sm:inline">
          Reelm<span className="text-accent-text">.</span>
        </span>
      </NavLink>

      <span aria-hidden="true" className="mx-5 hidden h-6 w-px flex-none bg-line-soft sm:block" />

      {/* The negative margin pays back the links' own padding, so the row still starts
          where it did against the divider. */}
      <nav className="ml-1.5 flex items-center gap-0.5 sm:-ml-2.5">
        {LINKS.map(({ to, label, end }) => (
          <NavLink key={to} to={to} end={end} className={navLink}>
            {label}
          </NavLink>
        ))}
      </nav>

      <ThemeToggle />
    </header>
  );
}
