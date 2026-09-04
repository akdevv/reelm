/** Whoever is reading this already knows what time it is; the page may as well agree. */
const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

export type Standing = { value: string | number; label: string };

/**
 * Six words about you beats a slogan you have already read four hundred times.
 *
 * What the greeting is actually about follows it, in the order it matters. Numerals carry
 * ink and the words stay grey — a line of uniform mono grey read as a caption nobody set.
 */
export default function Greeting({ standing }: { standing: Standing[] }) {
  return (
    <>
      <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
        {greeting()}
        <span className="text-accent-text">.</span>
      </h1>

      <p className="mt-4 flex min-h-5 flex-wrap items-baseline gap-x-2.5 gap-y-1 font-mono text-[12px] text-ink-3">
        {standing.map((entry, index) => (
          <span key={entry.label} className="flex items-baseline gap-2.5">
            {index > 0 && (
              <span aria-hidden="true" className="text-ink-3/35">
                ·
              </span>
            )}
            <span className="tabular-nums text-ink">{entry.value}</span>
            {entry.label}
          </span>
        ))}
      </p>
    </>
  );
}
