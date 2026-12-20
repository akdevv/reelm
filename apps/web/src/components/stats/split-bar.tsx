import { fmt } from "@/components/stats/format";

/** Films against shows as one split bar. */
export default function SplitBar({ films, shows }: { films: number; shows: number }) {
  const total = films + shows;
  const share = total ? films / total : 0;

  return (
    <div>
      <div className="mb-3.5 flex h-2.5 overflow-hidden rounded-full bg-raised">
        <span
          style={{ width: `${(share * 100).toFixed(1)}%`, animationDelay: "260ms" }}
          className="block origin-left animate-[wipe_720ms_var(--ease-out)_backwards] bg-accent"
        />
        <span
          style={{ width: `${((1 - share) * 100).toFixed(1)}%`, animationDelay: "260ms" }}
          className="block origin-left animate-[wipe_720ms_var(--ease-out)_backwards] bg-line"
        />
      </div>

      <div className="flex gap-x-6 gap-y-3 max-sm:flex-wrap max-sm:justify-between max-sm:gap-x-4 max-sm:pr-1">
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
