import type { CSSProperties } from "react";

import Poster from "@/components/common/poster";
import { meshOf, usePalette } from "@/lib/palette";
import { art, type ShowcaseTitle } from "@/lib/showcase";

/** Half-circle bites where the halves meet, so the tear line looks perforated. */
const BITE = "transparent 9px, #000 9.5px";
const BODY_MASK: CSSProperties = {
  maskImage: `radial-gradient(circle at 100% 0, ${BITE}), radial-gradient(circle at 100% 100%, ${BITE})`,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
};
const STUB_MASK: CSSProperties = {
  maskImage: `radial-gradient(circle at 0 0, ${BITE}), radial-gradient(circle at 0 100%, ${BITE})`,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
};

/** Fixed barcode widths, so it never reshuffles. */
const BARS = [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2, 1, 3, 1, 2, 1, 1, 2, 1, 3];

/**
 * A verdict drawn as a ticket stub. On hover the stub starts to tear away. Tinted with
 * the poster's colours.
 */
export function Ticket({
  title,
  facts,
  score,
  note,
  tags = [],
}: {
  title: ShowcaseTitle;
  facts: string;
  score: number;
  note?: string;
  tags?: string[];
}) {
  const colors = usePalette(art(title));

  return (
    <div className="@container group/ticket flex w-full max-w-[540px] items-stretch drop-shadow-[0_22px_30px_rgb(0_0_0/0.45)] light:drop-shadow-[0_14px_22px_rgb(70_48_26/0.14)]">
      <div
        style={BODY_MASK}
        className="relative isolate grid grid-cols-[auto_1fr] min-w-0 flex-1 items-center gap-x-5 gap-y-3 overflow-hidden rounded-l-md border border-r-0 border-line bg-surface p-5 @max-md:gap-3 @max-md:p-3"
      >
        {colors && (
          <span
            aria-hidden="true"
            style={{ background: meshOf(colors) }}
            className="absolute inset-0 -z-10 opacity-45 light:opacity-20"
          />
        )}
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-linear-to-r from-surface/20 to-surface/85"
        />

        <Poster
          path={art(title)}
          title={title}
          size="w342"
          monogram="text-[14px]"
          className="w-24 @md:row-span-2 rounded-sm shadow-card ring-1 ring-ink/15 @max-md:w-16 @max-[330px]:w-12"
        />
        <div className="min-w-0 @md:self-end">
          <p className="font-display text-[34px] leading-none text-ink @max-md:text-[28px]">
            {title}
            <span className="text-accent-text">.</span>
          </p>
          <p className="mt-2 text-[13px] text-ink-2">{facts}</p>
        </div>
        <div className="@md:self-start @max-md:col-span-2">
          {note && (
            <p className="text-[14px] leading-snug text-ink text-pretty @max-md:text-[13px]">
              “{note}”
            </p>
          )}
          {tags.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 @max-md:gap-x-2 @max-md:mt-2 text-[12.5px] text-ink-3">
              {tags.map((tag) => (
                <span key={tag}>#{tag}</span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div
        style={STUB_MASK}
        className="relative flex w-28 flex-none origin-bottom-left flex-col items-center justify-between rounded-r-md border border-l-0 border-line bg-raised py-5 transition-[rotate,translate] duration-500 ease-[var(--ease-out)] motion-safe:group-hover/ticket:rotate-2 motion-reduce:transition-none @max-md:w-20 @max-[330px]:w-17"
      >
        <span
          aria-hidden="true"
          className="absolute inset-y-3 left-0 w-[3px] bg-[radial-gradient(circle,var(--color-canvas)_1.2px,transparent_1.6px)] bg-[length:3px_8px]"
        />
        <span className="text-[12px] text-ink-2">Your score</span>
        <span className="font-display text-[64px] leading-none text-accent-text @max-md:text-[50px]">
          {score}
          <span className="text-[18px] text-ink-3">/10</span>
        </span>
        <span
          aria-hidden="true"
          className="flex h-5 items-stretch gap-px opacity-50 @max-md:scale-x-80"
        >
          {BARS.map((width, i) => (
            <span key={i} style={{ width }} className="bg-ink" />
          ))}
        </span>
      </div>
    </div>
  );
}
