import type { ReactNode } from "react";
import { Link } from "react-router";

import { PosterDrift } from "@/components/common/poster-wall";
import Logo from "@/components/layout/logo";
import ThemeToggle from "@/components/layout/theme-toggle";
import { cn } from "@/lib/cn";

/**
 * Layout for sign in, sign up and reset: the form on the left, a poster panel on the
 * right (desktop only). The form hangs from a fixed line, so new fields grow it downward.
 */
export default function AuthShell({
  children,
  compactOnMobile = false,
}: {
  children: ReactNode;
  compactOnMobile?: boolean;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex min-h-dvh min-w-0 flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-10 sm:pt-7">
        <header className="flex items-center justify-between">
          <Link
            to="/"
            className="group -m-1.5 flex items-center gap-2.5 rounded-sm p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <Logo className="h-4.75 w-7.75 flex-none text-accent transition-transform duration-200 ease-out group-hover:rotate-[-4deg] motion-reduce:transition-none" />
            <span className="font-wordmark text-[25px] leading-none text-ink transition-opacity duration-150 ease-out group-hover:opacity-80">
              Reelm<span className="text-accent-text">.</span>
            </span>
          </Link>
          <ThemeToggle />
        </header>

        <div
          className={cn(
            "flex flex-1 justify-center pt-[clamp(2.5rem,13vh,9rem)] pb-14",
            compactOnMobile ? "max-sm:pt-5 max-sm:pb-0" : "max-sm:pt-[5vh] max-sm:pb-8",
          )}
        >
          <div className="w-full max-w-[23rem]">{children}</div>
        </div>

        <p className={cn("text-center text-[12px] text-ink-3", compactOnMobile && "max-sm:hidden")}>
          Your archive is yours. Export it any time.
        </p>
      </div>

      <aside
        aria-hidden="true"
        className="relative isolate hidden overflow-hidden border-l border-line-soft bg-surface lg:block"
      >
        <PosterDrift className="h-[145%] w-[max(150%,105svh)] gap-3.5" imageClassName="" />

        {/* Fade from the top so the panel's text reads over the posters. */}
        <span className="absolute inset-0 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-surface)_94%,transparent)_0%,color-mix(in_oklab,var(--color-surface)_88%,transparent)_36%,color-mix(in_oklab,var(--color-surface)_40%,transparent)_52%,transparent_66%)]" />

        <div className="relative px-8 pt-10 sm:px-12 lg:pt-[clamp(3.5rem,11vh,7rem)] xl:px-16">
          <p className="font-display text-[clamp(34px,3.4vw,56px)] leading-[0.98] tracking-[-0.025em] text-ink">
            Every film.
            <br />
            Every episode.
            <br />
            <span className="text-ink-2">One archive</span>
            <span className="text-accent-text">.</span>
          </p>
          <p className="mt-4 max-w-[40ch] text-[14px] leading-relaxed text-pretty text-ink-2">
            Log what you watch, score it, keep shelves with friends, and ask your AI what to put on
            tonight.
          </p>
        </div>
      </aside>
    </div>
  );
}
