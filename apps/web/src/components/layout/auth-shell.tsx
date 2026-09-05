import type { ReactNode } from "react";

import PosterWall from "@/components/common/poster-wall";

/**
 * The signed-out composition: one card, centred, on the moving wall.
 *
 * The card belongs because it is not a new object: the app already has a surface that
 * floats above other content — the dialog — and this is that recipe, at `raised` rather
 * than `surface` so it sits a step above the wall instead of matching it.
 *
 * No pool behind it and only a short shadow: a wide soft halo around a small card reads
 * as a smudge on the artwork rather than as depth. The separation comes from the card's
 * own value sitting below the wall's, which is quieter and truer than casting light.
 */
export default function AuthShell({ children }: { children: ReactNode }) {
  return (
    <>
      <PosterWall />

      <section className="relative isolate z-[2] flex min-h-[calc(100dvh-13rem)] items-center justify-center py-10 max-sm:min-h-[calc(100dvh-9.5rem)] max-sm:py-6">
        <div className="relative w-full max-w-96 animate-[arrive_620ms_var(--ease-out)_backwards] rounded-md border border-ink/8 bg-[linear-gradient(to_bottom,color-mix(in_oklab,var(--color-surface)_95%,var(--color-accent)),color-mix(in_oklab,var(--color-canvas)_97%,var(--color-accent)))] px-8 py-9 shadow-[0_10px_28px_-18px_rgba(0,0,0,0.55)] inset-ring-1 inset-ring-ink/4 max-sm:px-6 max-sm:py-8 light:border-line light:bg-[linear-gradient(to_bottom,var(--color-surface),color-mix(in_oklab,var(--color-surface)_97%,var(--color-accent)))] light:shadow-card light:inset-ring-0">
          {/* The room's lamp is amber and it is above; the top edge of anything in here
              catches a little of it. One pixel, at a twelfth strength — the difference
              between an object under a light and a rectangle filled with colour. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-px bg-linear-to-r from-transparent via-accent/25 to-transparent light:via-accent/20"
          />

          {children}
        </div>
      </section>
    </>
  );
}
