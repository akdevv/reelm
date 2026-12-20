/** Score distribution: ten columns, the peak in accent. Shows what an average hides. */
/** Hatch pattern: 45°, 5px pitch. */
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
      <div className="flex h-60 items-end gap-1.5 border-b border-line-soft pb-px max-sm:h-44 max-sm:gap-1">
        {counts.map((count, index) => {
          const on = count === peak && count > 0;

          return (
            // The bar is a share of the column, so the chart scales with its block.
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
                  // Other scores are hatched, so the most-given score is the only solid
                  // column.
                  ...(on ? null : { backgroundImage: HATCH }),
                }}
                // A zero still draws a hairline.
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
