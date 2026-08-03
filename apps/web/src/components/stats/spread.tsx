/**
 * How your scores fall. Ten columns off a baseline, the peak in accent — the shape says
 * what an average cannot: a 7.4 mean looks identical whether you rate everything a 7 or
 * split evenly between 5s and 9s.
 */
/** 45°, 5px pitch, one thread of ink per band. */
const HATCH =
  "repeating-linear-gradient(45deg, rgb(from var(--color-ink) r g b / 0.07) 0 1px, transparent 1px 5px)";

export default function Spread({ counts }: { counts: number[] }) {
  const peak = Math.max(...counts, 1);
  const total = counts.reduce((sum, count) => sum + count, 0);

  if (total === 0) {
    return (
      <p className="font-mono text-[10.5px] leading-relaxed text-ink-3">
        Rate a few titles and this fills in.
      </p>
    );
  }

  return (
    <div>
      {/* 144px left the shape squat once the count labels had taken their line off the
          top of each column — the chart exists to be read as a silhouette. */}
      <div className="flex h-60 items-end gap-1.5 border-b border-line-soft pb-px max-sm:h-44 max-sm:gap-1">
        {counts.map((count, index) => {
          const on = count === peak && count > 0;

          return (
            // The column is the full height and the bar is a share of it, so the chart
            // scales with whatever room the block is given rather than a fixed 84px.
            <div
              key={index}
              className="flex h-full flex-1 flex-col justify-end gap-1.5 text-center"
            >
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  on ? "text-accent-text" : "text-ink-3"
                }`}
              >
                {count || ""}
              </span>
              <span
                style={{
                  height: `${((count / peak) * 100).toFixed(1)}%`,
                  animationDelay: `${index * 35 + 320}ms`,
                  // Hatching, off the printed chart: the scores you did not give are drawn
                  // rather than filled, so the one you gave most is the only solid thing on
                  // the axis. Kept at a whisper — legible as texture, never as stripes.
                  ...(on ? null : { backgroundImage: HATCH }),
                }}
                // A zero still draws a hairline: an empty column is a fact about a score
                // you never give, and a gap says nothing at all.
                className={`block min-h-px origin-bottom animate-[tall_620ms_var(--ease-out)_backwards] rounded-t-[3px] ${
                  on ? "bg-accent" : "bg-raised"
                }`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex gap-1.5 max-sm:gap-1">
        {counts.map((_, index) => (
          <span
            key={index}
            className="flex-1 text-center font-mono text-[10px] tabular-nums text-ink-3"
          >
            {index + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
