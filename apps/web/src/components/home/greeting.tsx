import type { CSSProperties } from "react";
import { Link } from "react-router";
import { LuArrowUpRight } from "react-icons/lu";

import { cn } from "@/lib/cn";

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

const today = () =>
  new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

export type Standing = { value: string | number; label: string; to?: string };

/** On phones the greeting adds your first name and the counts become tiles. */
export default function Greeting({
  standing,
  name,
}: {
  standing: Standing[];
  name?: string | null;
}) {
  const first = name?.trim().split(/\s+/)[0];

  return (
    <div className="relative">
      {/* A warm wash at the top of the phone screen. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -top-24 -z-10 h-72 bg-[radial-gradient(70%_60%_at_15%_35%,color-mix(in_oklab,var(--color-accent)_16%,transparent),transparent)] sm:hidden light:opacity-60"
      />

      <p className="flex items-center gap-2 font-mono text-[11px] tracking-wider text-ink-3 uppercase">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent sm:hidden" />
        {today()}
      </p>
      <h1 className="mt-2 font-display text-[44px] leading-none text-ink max-sm:mt-2.5 max-sm:text-[40px] max-sm:leading-[0.98]">
        {greeting()}
        {first && (
          <span className="sm:hidden">
            ,<br />
            <span className="text-ink-2">{first}</span>
          </span>
        )}
        <span className="text-accent-text">.</span>
      </h1>

      {standing.length > 0 && (
        <ul
          style={{ "--n": standing.length === 4 ? 2 : standing.length } as CSSProperties}
          className="mt-6 grid grid-cols-[repeat(var(--n),minmax(0,1fr))] gap-2 sm:inline-grid sm:auto-cols-[minmax(10rem,auto)] sm:grid-flow-col sm:grid-cols-none sm:gap-0 sm:divide-x sm:divide-line-soft sm:overflow-hidden sm:rounded-md sm:border sm:border-line-soft sm:bg-surface/40"
        >
          {standing.map(({ label, value, to }) => {
            const cell =
              "relative block h-full px-3.5 py-3 max-sm:rounded-md max-sm:border max-sm:border-line-soft max-sm:bg-surface/60 max-sm:py-3.5 sm:px-5 sm:py-3.5";
            const stat = (
              <>
                <span className="block font-display text-[28px] leading-none text-ink tabular-nums sm:text-[32px]">
                  {value}
                </span>
                <span className="mt-2 block truncate font-mono text-[10px] tracking-wider text-ink-3 uppercase transition-colors group-hover:text-accent-text group-focus-visible:text-accent-text sm:mt-1.5">
                  {label}
                </span>
              </>
            );
            return (
              <li key={label} className="min-w-0">
                {to ? (
                  <Link
                    to={to}
                    className={cn(
                      cell,
                      "group outline-none transition-colors duration-150 ease-out hover:bg-raised/50 focus-visible:bg-raised/50 active:bg-raised/60",
                    )}
                  >
                    {stat}
                    <LuArrowUpRight
                      size={13}
                      aria-hidden="true"
                      className="absolute top-3 right-3 text-ink-3/70 sm:hidden"
                    />
                  </Link>
                ) : (
                  <span className={cell}>{stat}</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
