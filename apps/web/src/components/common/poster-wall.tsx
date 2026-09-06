import { posterUrl } from "@/lib/api";
import { SHOWCASE } from "@/lib/showcase";

/**
 * The signed-out ground: columns of real artwork drifting past, dimmed until they are
 * atmosphere rather than content.

 *
 * Posters and not an illustration, because they are what the product is made of — a page
 * that sells an archive should be built out of the archive.
 */

/**
 * Six columns, dealt round-robin so neighbours never repeat a poster side by side.
 *
 * Count sets scale. Four put one poster across a third of the frame and the wall read as
 * a single blurred still; eight shrank the artwork to texture. Six is the size where a
 * poster is still a poster and the frame still holds a shelf of them.
 */
const COLUMNS = 6;
const columns = Array.from({ length: COLUMNS }, (_, column) =>
  SHOWCASE.filter((_, index) => index % COLUMNS === column),
);

/** Adjacent columns run opposite ways at unequal speeds, or the wall reads as one sheet. */
const PACE = ["110s", "86s", "128s", "96s", "118s", "78s"];

export default function PosterWall({ pinned = true }: { pinned?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none z-0 overflow-hidden ${
        // Pinned, it is the ground for a page that is one screen tall. Unpinned, it
        // belongs to the hero alone and scrolls away with it, fading out at the bottom
        // rather than being cut off mid-poster.
        pinned
          ? "fixed inset-0"
          : // Full bleed, and up past the furniture. The page it sits on is a padded
            // column that starts below the bar — 24px of page padding, a 56px bar and its
            // margin — so the wall climbs back out to the top of the window and runs the
            // width of it. It fades out at the bottom rather than being cut off
            // mid-poster.
            "absolute -top-25 left-1/2 h-[112svh] w-screen -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_62%,transparent_99%)] sm:-top-32"
      }`}
    >
      <div className="absolute inset-0">
        {/* Tilted and oversized so no column end or outer edge is ever in frame. */}
        <div className="absolute top-1/2 left-1/2 flex h-[190vh] w-[260vw] -translate-x-1/2 -translate-y-1/2 rotate-[-9deg] gap-2.5 sm:w-[132vw] sm:gap-3.5">
          {columns.map((posters, index) => (
            <div
              key={index}
              style={{ animationDuration: PACE[index % PACE.length] }}
              className={`flex flex-1 flex-col gap-3 animate-[drift_linear_infinite] will-change-transform motion-reduce:animate-none sm:gap-4 ${
                index % 2 ? "[animation-direction:reverse]" : ""
              }`}
            >
              {/* Twice through, so -50% lands exactly where it started. */}
              {[...posters, ...posters].map(({ path, title }, position) => (
                <img
                  key={`${path}-${position}`}
                  title={title}
                  src={posterUrl(path, "w342") ?? undefined}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="aspect-2/3 w-full flex-none rounded-sm object-cover opacity-80 brightness-[0.62] saturate-[1.2] sm:opacity-72 sm:brightness-[0.58] light:opacity-52 light:brightness-[1.12] light:saturate-[0.9] sm:light:opacity-46"
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Wide: a vignette rather than a side-weighted ramp. The card sits in the middle
          now, so the ground has to be quietest in the middle and open at the edges — the
          old ellipse hung its darkness off the left, where nothing is standing. */}
      <div className="absolute inset-0 max-sm:hidden bg-[radial-gradient(120%_120%_at_50%_50%,color-mix(in_oklab,var(--color-canvas)_54%,transparent)_0%,color-mix(in_oklab,var(--color-canvas)_52%,transparent)_45%,var(--color-canvas)_100%)] light:bg-[radial-gradient(120%_120%_at_50%_50%,color-mix(in_oklab,var(--color-canvas)_70%,transparent)_0%,color-mix(in_oklab,var(--color-canvas)_66%,transparent)_45%,var(--color-canvas)_100%)]" />

      {/* Narrow: the same ellipse covers a phone entirely at its darkest stop, so the wall
          disappears and the page is black with ghosts in it. A band instead — dark at the
          ends where the navbar and the fold are, open across the middle. */}
      <div className="absolute inset-0 sm:hidden bg-[linear-gradient(to_bottom,var(--color-canvas)_0%,color-mix(in_oklab,var(--color-canvas)_62%,transparent)_26%,color-mix(in_oklab,var(--color-canvas)_58%,transparent)_66%,var(--color-canvas)_100%)] light:bg-[linear-gradient(to_bottom,var(--color-canvas)_0%,color-mix(in_oklab,var(--color-canvas)_74%,transparent)_26%,color-mix(in_oklab,var(--color-canvas)_72%,transparent)_66%,var(--color-canvas)_100%)]" />

      {/* Only the ends: the navbar needs a ground to sit on, and the wall should leave the
          frame rather than stop at it. */}
      <div className="absolute inset-0 max-sm:hidden bg-linear-to-b from-canvas via-transparent via-40% to-canvas/90" />
    </div>
  );
}
