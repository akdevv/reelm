import { NavLink } from "react-router";

import Logo from "@/components/logo";
import ThemeToggle from "@/components/theme-toggle";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/archive", label: "Archive", end: false },
  { to: "/stats", label: "Stats", end: false },
];

const navLink = ({ isActive }: { isActive: boolean }) =>
  [
    // Preserve a 40px touch target on narrow screens.
    "rounded-sm py-3 text-[13px] outline-none transition-colors duration-150 ease-out sm:py-2",
    "focus-visible:ring-2 focus-visible:ring-accent/50",
    isActive ? "text-accent-text" : "text-ink-2 hover:text-ink",
  ].join(" ");

export default function Navbar() {
  return (
    /* Cover the sticky offset so content does not show through. */
    <header className="sticky top-6 z-50 mb-12 flex h-14 items-center rounded-md border border-line-soft bg-surface/80 px-4 backdrop-blur-xl sm:px-5 before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-canvas before:content-['']">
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

      <nav className="ml-4 flex items-center gap-4 sm:ml-0">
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
