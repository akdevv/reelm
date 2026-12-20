import type { Row } from "@/components/stats/format";

/**
 * Horizontal bars: label and value on one line, the track below. The biggest row is in
 * accent.
 */
export default function Bars({ rows, empty = "Nothing yet." }: { rows: Row[]; empty?: string }) {
  if (rows.length === 0) {
    return <p className="font-mono text-[10.5px] leading-relaxed text-ink-3">{empty}</p>;
  }

  // The leader is the biggest row, not the first: "By decade" is sorted oldest first.
  const top = Math.max(...rows.map((row) => row.fraction));

  return (
    <div className="flex flex-col gap-3.5">
      {rows.map((row, index) => {
        const lead = row.fraction >= top;

        return (
          <div key={row.key}>
            <div className="mb-1.5 flex items-baseline gap-2.5">
              <span
                className={`min-w-0 flex-1 truncate text-[13px] ${lead ? "text-ink" : "text-ink-2"}`}
              >
                {row.label}
              </span>
              <span
                className={`flex-none font-mono text-[11.5px] tabular-nums ${
                  lead ? "text-accent-text" : "text-ink-3"
                }`}
              >
                {row.value}
              </span>
            </div>

            <div className="h-[5px] overflow-hidden rounded-full bg-raised">
              <span
                style={{
                  width: `${(row.fraction * 100).toFixed(1)}%`,
                  animationDelay: `${index * 45 + 320}ms`,
                }}
                // Half-opacity ink, so short bars don't look empty in dark mode.
                className={`block h-full origin-left animate-[wipe_700ms_var(--ease-out)_backwards] rounded-full ${
                  lead ? "bg-accent" : "bg-ink-3/55"
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
