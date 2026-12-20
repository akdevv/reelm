import { Link } from "react-router";
import { LuArrowRight } from "react-icons/lu";

import Poster from "@/components/common/poster";
import { Button } from "@/components/ui/button";
import { art } from "@/lib/showcase";

const covers = [
  ["Spirited Away", "-translate-x-[76%] -rotate-12"],
  ["The Dark Knight", "translate-x-[76%] rotate-12"],
  ["The Shawshank Redemption", "-translate-y-[9%]"],
] as const;

export default function Close() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-y-10 border-t border-line py-16 text-center md:grid-cols-2 md:py-24 md:text-left">
      <div>
        <h2 className="mx-auto max-w-[10em] text-balance font-display text-[clamp(40px,5vw,64px)] leading-[1.02] tracking-[-0.025em] text-ink md:mx-0">
          Start with the last thing you watched<span className="text-accent-text">.</span>
        </h2>

        <p className="mt-5 text-balance text-[15px] leading-relaxed text-ink-2">
          Log your first film or episode. Your archive is free and private.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
          <Button asChild size="lg" className="group max-[360px]:px-4!">
            <Link to="/login?mode=signup">
              Start your archive
              <LuArrowRight
                size={16}
                aria-hidden="true"
                className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
              />
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="max-[360px]:px-4!">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="relative isolate row-start-1 grid place-items-center md:col-start-2"
      >
        <div className="absolute -inset-y-10 inset-x-0 -z-10 bg-[radial-gradient(ellipse,var(--color-accent-wash),transparent_70%)]" />
        {covers.map(([title, pose]) => (
          <div
            key={title}
            className={`group/cover col-start-1 row-start-1 w-[clamp(5rem,22vw,7rem)] md:w-[clamp(7rem,12vw,10rem)] ${pose}`}
          >
            <Poster
              title={title}
              path={art(title)}
              size="w342"
              className="w-full rounded-sm shadow-[0_14px_32px_-8px_rgb(0_0_0/0.55)] ring-1 ring-ink/15 transition-[translate,scale,filter] duration-300 ease-out group-hover/cover:brightness-110 motion-safe:group-hover/cover:-translate-y-2 motion-safe:group-hover/cover:scale-[1.035]"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
