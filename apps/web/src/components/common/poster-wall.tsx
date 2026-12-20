import { posterUrl } from "@/lib/api";
import { SHOWCASE } from "@/lib/showcase";

/** Signed-out background: columns of real posters drifting past, dimmed. */

/** Six columns, dealt round-robin so neighbours never repeat. */
const COLUMNS = 6;
const columns = Array.from({ length: COLUMNS }, (_, column) =>
  SHOWCASE.filter((_, index) => index % COLUMNS === column),
);

/** Neighbouring columns run opposite ways at different speeds. */
const PACE = ["110s", "86s", "128s", "96s", "118s", "78s"];

/** Just the moving columns, sized by `className`. Tilted and centred. */
export function PosterDrift({
  className,
  imageClassName,
}: {
  className: string;
  imageClassName: string;
}) {
  return (
    <div
      className={`absolute top-1/2 left-1/2 flex items-start -translate-x-1/2 -translate-y-1/2 rotate-[-9deg] ${className}`}
    >
      {columns.map((posters, index) => (
        <div
          key={index}
          style={{ animationDuration: PACE[index % PACE.length] }}
          className={`flex min-w-0 flex-1 flex-col gap-3 pb-3 sm:pb-4 animate-[drift_linear_infinite] will-change-transform motion-reduce:animate-none sm:gap-4 ${
            index % 2 ? "[animation-direction:reverse]" : ""
          }`}
        >
          {/* Twice through, so -50% lands where it started. */}
          {[...posters, ...posters].map(({ path, title }, position) => (
            <img
              key={`${path}-${position}`}
              title={title}
              src={posterUrl(path, "w342") ?? undefined}
              alt=""
              loading="lazy"
              decoding="async"
              className={`aspect-2/3 w-full flex-none rounded-sm object-cover ${imageClassName}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * The landing hero background: full bleed, up behind the navbar, fading out at the
 * bottom.
 */
export default function PosterWall() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-25 left-1/2 z-0 h-[clamp(40rem,100svh,66rem)] max-sm:h-[clamp(38rem,100svh-4rem,52rem)] w-screen -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(to_bottom,black_62%,transparent_99%)] sm:-top-32"
    >
      <div className="absolute inset-0">
        {/* Tilted and oversized so no column end or edge is ever in frame. */}
        <PosterDrift
          className="h-[145%] w-[max(250vw,165svh)] gap-2.5 sm:w-[max(132vw,105svh)] sm:gap-3.5"
          imageClassName="opacity-90 brightness-[0.78] saturate-[1.1] max-sm:opacity-75 max-sm:brightness-[0.72] light:opacity-80 light:brightness-[1.02] light:saturate-[0.95]"
        />
      </div>

      {/* Wide screens: solid behind the copy, posters on the right. */}
      <div className="absolute inset-0 max-sm:hidden bg-[linear-gradient(to_right,var(--color-canvas)_0%,var(--color-canvas)_32%,color-mix(in_oklab,var(--color-canvas)_90%,transparent)_44%,color-mix(in_oklab,var(--color-canvas)_60%,transparent)_54%,color-mix(in_oklab,var(--color-canvas)_14%,transparent)_68%,transparent_82%)]" />

      {/* Keep tablet copy legible and let more artwork through above the phone headline. */}
      <div className="absolute inset-0 hidden sm:max-lg:block bg-linear-to-r from-canvas via-canvas/65 via-55% to-transparent" />
      <div className="absolute inset-0 sm:hidden bg-[linear-gradient(to_bottom,var(--color-canvas)_0%,color-mix(in_oklab,var(--color-canvas)_44%,transparent)_16%,color-mix(in_oklab,var(--color-canvas)_84%,transparent)_43%,var(--color-canvas)_100%)] light:bg-[linear-gradient(to_bottom,var(--color-canvas)_0%,color-mix(in_oklab,var(--color-canvas)_64%,transparent)_16%,color-mix(in_oklab,var(--color-canvas)_92%,transparent)_43%,var(--color-canvas)_100%)]" />

      {/* Fade at the ends only. */}
      <div className="absolute inset-0 max-sm:hidden bg-linear-to-b from-canvas via-transparent via-40% to-canvas/90" />
    </div>
  );
}
