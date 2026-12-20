import type { ReactNode } from "react";
import { LuClock } from "react-icons/lu";

import { fmt, parts } from "@/components/stats/format";

/** The page's headline number in the display serif, with small mono units. */
export default function Hero({
  kicker,
  minutes,
  lede,
  aside,
  control,
}: {
  kicker: string;
  minutes: number;
  lede: ReactNode;
  aside?: ReactNode;
  /** The scope switch, on the same line as the label it changes. */
  control?: ReactNode;
}) {
  return (
    // Keyed on the number so switching scope replays the animation.
    <div key={minutes} className="pb-7">
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <p className="flex min-w-0 flex-1 animate-[rise_500ms_var(--ease-out)_backwards] items-center gap-2.5 font-mono text-[11px] tracking-[0.09em] text-ink-2 uppercase">
          <LuClock size={12} strokeWidth={2} aria-hidden="true" className="flex-none text-ink-3" />
          <span className="truncate">{kicker}</span>
        </p>
        {control}
      </div>

      <div className="grid items-end gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative isolate">
          {/* A soft glow under the number. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-4 left-[-6%] -z-10 h-24 w-[min(560px,92%)] animate-[rise_900ms_var(--ease-out)_120ms_backwards] rounded-[50%] bg-[radial-gradient(closest-side,var(--color-accent-wash),transparent)] blur-2xl"
          />

          {/* Sized so the widest value ("999d 23h") still fits a 360px screen. */}
          <p className="font-display text-[clamp(62px,11.5vw,132px)] leading-[0.86] tracking-[-0.022em] tabular-nums text-ink max-sm:text-[min(132px,34vw)]">
            {parts(fmt(minutes)).map((part, index) =>
              part.unit ? (
                <span
                  key={index}
                  style={{ animationDelay: `${140 + index * 70}ms` }}
                  className="mr-[0.3em] ml-[0.06em] inline-block animate-[unveil_760ms_var(--ease-out)_backwards] font-mono text-[0.3em] tracking-[-0.01em] text-ink-2"
                >
                  {part.text}
                </span>
              ) : (
                // Each run of digits wipes up in turn: days, then hours.
                <span
                  key={index}
                  style={{ animationDelay: `${140 + index * 70}ms` }}
                  className="inline-block animate-[unveil_760ms_var(--ease-out)_backwards]"
                >
                  {part.text}
                </span>
              ),
            )}
          </p>

          <p className="mt-4 max-w-[44ch] animate-[rise_620ms_var(--ease-out)_260ms_backwards] text-[14px] text-ink-2">
            {lede}
          </p>
        </div>

        {aside}
      </div>
    </div>
  );
}

/** A number inside a sentence. */
export function Figure({ children }: { children: ReactNode }) {
  return <b className="font-medium tabular-nums text-ink">{children}</b>;
}
