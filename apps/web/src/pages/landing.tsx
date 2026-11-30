import { useEffect } from "react";
import { Link } from "react-router";
import { LuArrowDown } from "react-icons/lu";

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
    // The wall is positioned against this, so it ends where the hero does.
    <div className="relative">
      <PosterWall pinned={false} />

      <section className="relative z-[2] flex min-h-[calc(100dvh-11rem)] flex-col justify-center py-10 max-sm:min-h-[calc(100dvh-9.5rem)] max-sm:items-center max-sm:py-6 max-sm:text-center">
        <title>Reelm — a personal film and TV archive.</title>
        <meta
          name="description"
          content="Keep every film and show you've watched: scores, tags, episode progress and the hours behind them."
        />

        <h1 className="group max-w-[11ch] animate-[rise_560ms_var(--ease-out)_backwards] font-display text-[clamp(56px,8vw,104px)] leading-[0.86] tracking-[-0.025em] text-ink max-sm:max-w-[13ch] max-sm:text-[44px]">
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

        <p className="mt-8 max-w-[44ch] animate-[rise_620ms_var(--ease-out)_300ms_backwards] text-[17px] leading-relaxed text-ink-2 max-sm:text-[15px]">
          A private ledger for films and television. What you watched, what you made of it, and the
          hours they came to.
        </p>

        <div className="mt-10 flex animate-[rise_620ms_var(--ease-out)_380ms_backwards] flex-wrap items-center gap-3 max-sm:w-full max-sm:justify-center">
          {/* To the card, not to a provider: there are three ways in, and picking one is
              the visitor's call. */}
          <Button asChild size="lg" className="max-sm:flex-1">
            <Link to="/login?mode=signup">Start your archive</Link>
          </Button>

          <a
            href="#what"
            className="group inline-flex h-11 flex-none items-center justify-center gap-2 rounded-sm border border-ink/15 bg-ink/8 px-6 text-[14px] text-ink shadow-[0_10px_30px_-18px_rgba(0,0,0,0.9)] backdrop-blur-md transition-[background-color,border-color,transform] duration-150 ease-out outline-none hover:border-ink/25 hover:bg-ink/14 focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] motion-reduce:transition-none light:border-ink/12 light:bg-ink/6"
          >
            See what it does
            <LuArrowDown
              size={15}
              aria-hidden="true"
              className="transition-transform duration-200 ease-out group-hover:translate-y-0.5 motion-reduce:transition-none"
            />
          </a>
        </div>

        <p className="mt-7 animate-[rise_620ms_var(--ease-out)_440ms_backwards] text-[13.5px] text-ink-3">
          Free, and yours to export whenever you like.
        </p>
      </section>

      <div className="relative z-[2]">
        <Showcase />
        <Mcp />
        <Close />
      </div>

      {/* The page wrapper leaves 80px of padding under everything, and the canvas glow
          shows through it as a warm smudge below the footer. The footer swallows that
          padding so the page ends where the footer ends. */}
      <footer className="relative z-[2] -mb-20 border-t border-line-soft bg-canvas pt-16 pb-20">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1.2fr)_auto] gap-x-16 gap-y-12 max-lg:grid-cols-1 max-lg:gap-x-0">
          <div>
            <p className="flex items-center gap-2.5">
              <Logo className="h-5 w-8 flex-none text-accent" />
              <span className="font-wordmark text-[27px] leading-none text-ink">
                Reelm<span className="text-accent-text">.</span>
              </span>
            </p>

            <p className="mt-4 max-w-[36ch] text-[13.5px] leading-relaxed text-ink-3">
              A personal film and television archive. Free, self-hostable, and yours to export on
              the way out.
            </p>
          </div>

          <div className="flex gap-16 max-sm:flex-wrap max-sm:gap-x-14 max-sm:gap-y-9">
            <FooterColumn title="The page">
              <FooterLink href="#what" external={false}>
                What it does
              </FooterLink>
              <FooterLink href="#mcp" external={false}>
                MCP server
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
          </div>
        </div>

        {/* TMDB asks for this line wherever their data is used, and it is used on every
            page of the app. */}
        <div className="mx-auto mt-16 flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line-soft pt-7 font-mono text-[10.5px] text-ink-3/70">
          <p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p>

          <p>
            Built by{" "}
            <a
              href="https://github.com/akdevv"
              target="_blank"
              rel="noreferrer"
              className="text-ink-3 underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 ease-out hover:text-ink-2 hover:decoration-ink-3"
            >
              @akdevv
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

/** A column of the footer: a heading nobody has to read, and links that do the work. */
function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">{title}</p>
      <ul className="mt-4 flex flex-col gap-2.5">{children}</ul>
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
  /** An anchor into this same page opens no tab. */
  external?: boolean;
}) {
  return (
    <li>
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className="text-[13px] text-ink-2 underline decoration-transparent decoration-1 underline-offset-4 transition-[color,text-decoration-color] duration-150 ease-out hover:text-ink hover:decoration-ink-3"
      >
        {children}
      </a>
    </li>
  );
}
