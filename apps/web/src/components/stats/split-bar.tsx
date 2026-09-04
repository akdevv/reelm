import { fmt } from "@/components/stats/format";

/**
 * Films against shows: one bar, two truths. A pie would have made two numbers look like
 * a whole pie chart's worth of finding; a single split bar says the same thing in 8px.
 */
export default function SplitBar({ films, shows }: { films: number; shows: number }) {
  const total = films + shows;
  const share = total ? films / total : 0;

  return (
    <div>
      <div className="mb-3.5 flex h-2 overflow-hidden rounded-full bg-raised">
        <span
          style={{ width: `${(share * 100).toFixed(1)}%`, animationDelay: "260ms" }}
          className="block origin-left animate-[wipe_720ms_var(--ease-out)_backwards] bg-accent"
        />
        <span
          style={{ width: `${((1 - share) * 100).toFixed(1)}%`, animationDelay: "260ms" }}
          className="block origin-left animate-[wipe_720ms_var(--ease-out)_backwards] bg-line"
        />
      </div>

      {/* Ranged across the full width on a phone rather than huddled at the left end:
          three facts on one line read as a strip, the way the rail below them does. */}
      <div className="flex gap-x-6 gap-y-3 max-sm:flex-wrap max-sm:justify-between max-sm:gap-x-4 max-sm:pr-1">
        {/* Two keys, not three: a "39 / 61" beside them put a number on the one thing
            the bar already draws, and it was the only key with nothing to point at. */}
        <Key swatch="bg-accent" label="Films" value={fmt(films)} />
        <Key swatch="bg-line" label="Shows" value={fmt(shows)} />
      </div>
    </div>
  );
}

function Key({ swatch, label, value }: { swatch?: string; label: string; value: string }) {
  return (
    <div className="font-mono text-[11px] text-ink-3">
      {swatch && (
        <span
          aria-hidden="true"
          className={`mr-1.5 inline-block size-[7px] rounded-[2px] ${swatch}`}
        />
      )}
      {label}
      <b className="mt-1 block text-[15px] font-normal tracking-[-0.01em] tabular-nums text-ink font-ui">
        {value}
      </b>
    </div>
  );
}
