import { useEffect } from "react";
import { Link } from "react-router";
import { LuArrowDown, LuArrowUp, LuArrowRight, LuArrowUpRight } from "react-icons/lu";

import PosterWall from "@/components/common/poster-wall";
import Logo from "@/components/layout/logo";
import Close from "@/components/landing/close";
import Mcp from "@/components/landing/mcp";
import Showcase from "@/components/landing/showcase";
import { Button } from "@/components/ui/button";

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
    // The wall is positioned against this, so it ends with the hero.
    <div id="top" className="relative scroll-mt-32">
      <PosterWall />

      <section className="relative z-[2] mx-auto flex min-h-[clamp(35rem,100svh-11rem,54rem)] max-w-6xl flex-col justify-center py-12 max-sm:min-h-[clamp(32rem,100svh-13rem,42rem)] max-sm:pt-16 max-sm:pb-8">
        <div>
          <title>Reelm · Track the films and shows you watch</title>
          <meta
            name="description"
            content="Track the films and shows you watch. Scores, notes, episode progress and stats. Free and open source."
          />

          <h1 className="group w-fit animate-[rise_560ms_var(--ease-out)_backwards] font-display text-[clamp(72px,8vw,104px)] leading-[0.94] tracking-[-0.025em] text-ink max-sm:text-[clamp(44px,17vw,80px)]">
            <span className="block animate-[unveil_800ms_var(--ease-out)_100ms_backwards]">
              Everything
            </span>{" "}
            <span className="block animate-[unveil_800ms_var(--ease-out)_190ms_backwards]">
              you’ve{" "}
              {/* The dot is inline-block (for its animation), so it's bound to the last
                 word or it wraps alone. */}
              <span className="whitespace-nowrap">
                watched
                <span className="inline-block text-accent-text transition-transform duration-300 ease-out group-hover:scale-125 motion-reduce:transition-none">
                  .
                </span>
              </span>
            </span>
          </h1>

          <p className="mt-7 max-w-[44ch] text-balance sm:max-lg:max-w-[min(52vw,40ch)] max-sm:max-w-[38ch] max-sm:mt-5 animate-[rise_620ms_var(--ease-out)_300ms_backwards] text-[17px] leading-relaxed text-ink-2 max-sm:text-[15.5px]">
            A private ledger for films and television. What you watched, what you made of it, and
            the hours they came to.
          </p>

          <div className="mt-9 max-sm:mt-7 flex animate-[rise_620ms_var(--ease-out)_380ms_backwards] flex-wrap items-center gap-3 max-sm:gap-5 max-[360px]:gap-3">
            {/* To the sign-up page, not a provider: the visitor picks how to sign in. */}
            <Button asChild size="lg" className="group max-sm:px-4! max-[360px]:px-3!">
              <Link to="/login">
                Start your archive
                <LuArrowRight
                  size={16}
                  aria-hidden="true"
                  className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                />
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              size="lg"
              className="group max-sm:border-0 max-sm:bg-transparent max-sm:bg-none max-sm:px-0! max-sm:shadow-none! max-sm:hover:bg-transparent"
            >
              <a href="#what">
                <span className="max-sm:hidden">See what it does</span>
                <span className="sm:hidden">Explore</span>
                <LuArrowDown
                  size={15}
                  aria-hidden="true"
                  className="transition-transform duration-200 ease-out group-hover:translate-y-0.5 motion-reduce:transition-none"
                />
              </a>
            </Button>
          </div>

          <p className="mt-5 max-sm:mt-4 animate-[rise_620ms_var(--ease-out)_440ms_backwards] text-[13.5px] text-ink-2">
            Free, and yours to export whenever you like.
          </p>
        </div>
      </section>

      <div className="relative z-[2]">
        <Showcase />
        <Mcp />
        <Close />
      </div>

      {/* Swallows the page's bottom padding so the glow doesn't show below the footer. */}
      <footer className="relative z-[2] -mb-20 bg-canvas pb-9">
        <div className="mx-auto grid max-w-6xl border-t border-line pt-12 max-sm:pt-9 grid-cols-[minmax(0,1.2fr)_auto] gap-x-12 gap-y-9 max-lg:grid-cols-1 max-lg:gap-x-0">
          <div>
            <p className="flex items-center gap-2.5">
              <Logo className="h-5 w-8 flex-none text-accent" />
              <span className="font-wordmark text-[27px] leading-none text-ink">
                Reelm<span className="text-accent-text">.</span>
              </span>
            </p>

            <p className="mt-3 max-w-[34ch] text-pretty text-[13.5px] leading-relaxed text-ink-3">
              Track every film and show you watch. Free, open source and self-hostable.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 sm:gap-x-6 lg:flex lg:gap-14">
            <FooterColumn title="Reelm">
              <FooterLink href="#what" external={false}>
                What it does
              </FooterLink>
              <FooterLink href="#mcp" external={false}>
                MCP server
              </FooterLink>
              <FooterLink href="/login?mode=signup" external={false}>
                Create an account
              </FooterLink>
              <FooterLink href="/login" external={false}>
                Sign in
              </FooterLink>
            </FooterColumn>

            <FooterColumn title="Project">
              <FooterLink href="https://github.com/akdevv/reelm">Source</FooterLink>
              <FooterLink href="https://github.com/akdevv/reelm/issues">Issues</FooterLink>
              <FooterLink href="https://github.com/akdevv/reelm#readme">Self-hosting</FooterLink>
            </FooterColumn>

            <FooterColumn title="Built on">
              <FooterLink href="https://www.themoviedb.org/">TMDB</FooterLink>
              <FooterLink href="https://www.justwatch.com/">JustWatch</FooterLink>
              <FooterLink href="https://workers.cloudflare.com/">Cloudflare</FooterLink>
            </FooterColumn>

            <FooterColumn title="Legal">
              <FooterLink href="/privacy" external={false}>
                Privacy
              </FooterLink>
              <FooterLink href="/terms" external={false}>
                Terms
              </FooterLink>
            </FooterColumn>
          </div>
        </div>

        {/* TMDB's required attribution. */}
        <div className="mx-auto mt-10 max-sm:mt-7 flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line-soft pt-5 text-[12px] text-ink-3">
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>

          <p className="sm:ml-auto">
            Built by{" "}
            <a
              href="https://github.com/akdevv"
              target="_blank"
              rel="noreferrer"
              className="inline-block py-1 text-ink-3 underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 ease-out hover:text-ink-2 hover:decoration-ink-3"
            >
              @akdevv
            </a>
          </p>
          <a
            href="#top"
            aria-label="Back to top"
            className="grid size-10 place-items-center rounded-full border border-line text-ink-2 transition-colors hover:border-ink-3 hover:text-ink"
          >
            <LuArrowUp size={16} aria-hidden="true" />
          </a>
        </div>
      </footer>
    </div>
  );
}

/** A footer column: a heading and links. */
function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-medium text-ink">{title}</p>
      <ul className="mt-2 flex flex-col gap-0.5">{children}</ul>
    </div>
  );
}

function FooterLink({
  href,
  children,
  external = true,
}: {
  href: string;
  children: React.ReactNode;
  /** In-page anchors don't open a new tab. */
  external?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className="group/link inline-flex items-center gap-1 py-1 max-sm:py-2 text-[13.5px] text-ink-2 transition-colors duration-150 ease-out hover:text-ink"
      >
        <span className="bg-linear-to-r from-accent to-accent bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 ease-out group-hover/link:bg-[length:100%_1px] motion-reduce:transition-none">
          {children}
        </span>
        {external && (
          <LuArrowUpRight
            size={12}
            aria-hidden="true"
            className="text-ink-3 opacity-65 transition-[opacity,translate] duration-200 ease-out group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:text-accent-text group-hover/link:opacity-100 motion-reduce:transition-none"
          />
        )}
      </a>
    </li>
  );
}
