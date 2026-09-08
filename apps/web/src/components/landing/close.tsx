import { Link } from "react-router";
import { SiGithub } from "react-icons/si";

import Reveal from "@/components/landing/reveal";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

/**
 * The second ask. Anyone still reading has scrolled past seven features, and sending
 * them back up the page to the only button on it is a design that forgot them.
 */
export default function Close() {
  return (
    <Reveal className="mx-auto max-w-6xl pb-24 max-sm:pb-16">
      <div className="border-t border-line-soft pt-16 text-center max-sm:pt-12">
        <h2 className="mx-auto max-w-[16ch] font-display text-[clamp(34px,5vw,58px)] leading-[0.98] tracking-[-0.025em] text-ink">
          Start with the last thing you watched<span className="text-accent-text">.</span>
        </h2>

        <p className="mx-auto mt-6 max-w-[46ch] text-[15px] leading-relaxed text-ink-2">
          Sign in with GitHub and file one title. The hours, the shelves and the friends can wait
          until there is something in there worth counting.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg" className="max-sm:w-full">
            <a href={api.auth.githubUrl}>
              <SiGithub size={16} aria-hidden="true" />
              Continue with GitHub
            </a>
          </Button>

          <Button asChild variant="outline" size="lg" className="max-sm:w-full">
            <Link to="/login">Sign in</Link>
          </Button>
        </div>
      </div>
    </Reveal>
  );
}
