import type { MetaSeason } from "@reelm/shared";

/**
 * Overall progress as one bar split at season boundaries. Each segment is sized by its
 * episode count and fills by the share watched.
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
