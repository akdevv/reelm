import { useEffect } from "react";
import { Link } from "react-router";
import { SiGithub } from "react-icons/si";

import PosterWall from "@/components/common/poster-wall";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

export default function Landing() {
  // For anyone who opens the console on a film archive at two in the morning.
  useEffect(() => {
    console.log(
      "%cReelm.%c\nA private ledger for films and television.\ngithub.com/akdevv/reelm",
      "font: 600 20px ui-serif, Georgia, serif; color: #ff6a1f",
      "color: #a9a9a9; font: 12px ui-monospace, monospace",
    );
  }, []);

  return (
    <>
      <PosterWall />

      <section className="relative z-[2] flex min-h-[calc(100dvh-13rem)] flex-col justify-center py-10 max-sm:min-h-[calc(100dvh-9.5rem)] max-sm:items-center max-sm:py-6 max-sm:text-center">
        <title>Reelm — a personal film and TV archive.</title>
        <meta
          name="description"
          content="Keep every film and show you've watched: scores, tags, episode progress and the hours behind them."
        />

        <h1 className="group max-w-[11ch] animate-[rise_560ms_var(--ease-out)_backwards] font-display text-[clamp(52px,7vw,84px)] leading-[0.88] tracking-[-0.025em] text-ink max-sm:max-w-[13ch] max-sm:text-[44px]">
          <span className="inline-block animate-[unveil_800ms_var(--ease-out)_100ms_backwards]">
            Everything
          </span>{" "}
          <span className="inline-block animate-[unveil_800ms_var(--ease-out)_190ms_backwards]">
            you’ve{" "}
            {/* The stop has to be inline-block to take a transform, and an inline-block is
                its own wrapping unit — left loose it broke to a line of its own and sat
                under the headline as a stray orange dot. Bound to the last word instead. */}
            <span className="whitespace-nowrap">
              watched
              <span className="inline-block text-accent-text transition-transform duration-300 ease-out group-hover:scale-125 motion-reduce:transition-none">
                .
              </span>
            </span>
          </span>
        </h1>

        <p className="mt-7 max-w-[34ch] animate-[rise_620ms_var(--ease-out)_300ms_backwards] text-[15px] leading-relaxed text-ink-2">
          A private ledger for films and television, and the hours they came to.
        </p>

        <Button
          asChild
          size="lg"
          className="mt-9 animate-[rise_620ms_var(--ease-out)_380ms_backwards] self-start max-sm:w-full max-sm:self-auto"
        >
          <a href={api.auth.githubUrl}>
            <SiGithub size={16} aria-hidden="true" />
            Continue with GitHub
          </a>
        </Button>

        <p className="mt-7 flex animate-[rise_620ms_var(--ease-out)_440ms_backwards] flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] tracking-[0.08em] text-ink-3 max-sm:justify-center">
          free
          <span aria-hidden="true" className="text-ink-3/30">
            ·
          </span>
          yours alone
          <span aria-hidden="true" className="text-ink-3/30">
            ·
          </span>
          <Link
            to="/login"
            className="underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 ease-out hover:text-ink-2 hover:decoration-ink-3"
          >
            sign in
          </Link>
        </p>
      </section>
    </>
  );
}
