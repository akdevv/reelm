import type { MetaSeason } from "@reelm/shared";

/**
 * The run, as one ruled bar broken at the season joins. Each segment is as wide as its
 * season is long and fills by the fraction watched, so a six-episode season and a
 * ninety-episode one both draw something legible — the per-episode cells this replaced
 * were finger-wide on a short show and sub-pixel on a long one.
 *
 * A plain bar could say 39%. This says which season you stopped in.
 */
export default function ProgressStrip({
  seasons,
  filled,
}: {
  seasons: MetaSeason[];
  filled: (season: MetaSeason) => number;
}) {
  return (
    <span aria-hidden="true" className="flex h-1 items-stretch gap-1">
      {seasons.map((season) => (
        <span
          key={season.season}
          style={{ flexGrow: Math.max(season.episodes, 1) }}
          className="relative min-w-1 overflow-hidden rounded-full bg-line-soft"
        >
          <span
            style={{ transform: `scaleX(${filled(season)})` }}
            className="block h-full origin-left rounded-full bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none"
          />
        </span>
      ))}
    </span>
  );
}
