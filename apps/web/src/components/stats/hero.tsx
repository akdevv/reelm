import type { ReactNode } from "react";
import { LuClock } from "react-icons/lu";

import { fmt, parts } from "@/components/stats/format";

/**
 * The one number the page exists to report, set in the display serif at the size the
 * title of a film gets — because that is what it is: the headline, not a metric in a
 * tile. Units ride along in mono at a third the size, so the numerals stay the thing
 * you read.
 */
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
  /** The scope switch. It belongs on the kicker's line, because the kicker is the thing
      it changes — floating above the page on its own it read as unattached furniture. */
  control?: ReactNode;
}) {
  return (
    // Keyed on the number so switching scope replays the arrival: the figure is the
    // answer to the switch, and a headline that swaps in place reads as a re-render.
    <div key={minutes} className="pt-2 pb-7">
      {/* The kicker names what the page is reporting and the switch changes it, so they
          share a line that runs the full width — inside the hero's left column the
          control landed halfway across the page, attached to nothing. */}
      <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        {/* A bare grey line of mono had nothing to stand against beside a bordered strip
            of four tabs, and read as a stray caption — the clock gives it a mark and the
            ink lifts it to a label. */}
        <p className="flex min-w-0 flex-1 animate-[rise_500ms_var(--ease-out)_backwards] items-center gap-2.5 font-mono text-[11px] tracking-[0.09em] text-ink-2 uppercase">
          <LuClock size={12} strokeWidth={2} aria-hidden="true" className="flex-none text-ink-3" />
          <span className="truncate">{kicker}</span>
        </p>
        {control}
      </div>

      <div className="grid items-end gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="relative isolate">
          {/* Light spilling off the figure, low and wide under the numerals rather than
              behind them: a glow centred on the text washes the strokes and costs the
              serif its edge. Sits under the baseline, so it reads as the number casting
              rather than a panel someone placed. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-4 left-[-6%] -z-10 h-24 w-[min(560px,92%)] animate-[rise_900ms_var(--ease-out)_120ms_backwards] rounded-[50%] bg-[radial-gradient(closest-side,var(--color-accent-wash),transparent)] blur-2xl"
          />

          {/* 11.5vw left the headline at 62px on a phone — a third of the column, which
              is a metric in a tile, not the thing the page exists to say. Instrument
              Serif sets this string at about 1.9× its own size, so 34vw reaches the same
              share of the line the desktop figure takes and still clears the widest
              value ("999d 23h", nearer 2.3×) on a 360px screen. */}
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
                // Each run of numerals wipes up from its own baseline, one after the
                // next — the days land before the hours, the way you read them.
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

/** The number inside a sentence — the only place on this page ink outranks the serif. */
export function Figure({ children }: { children: ReactNode }) {
  return <b className="font-medium tabular-nums text-ink">{children}</b>;
}

/**
 * Films against shows: one bar, two truths. A pie would have made two numbers look like
 * a whole pie chart's worth of finding; a single split bar says the same thing in 8px.
 */
export function Split({ films, shows }: { films: number; shows: number }) {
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

/**
 * The rail under the hero: ruled top and bottom, one cell per fact, divided by hairlines
 * rather than boxed. Numbers are serif; a fact whose answer is a word (a genre name) is
 * set in sans and accented, because a word in 30px serif reads as a heading.
 */
export function Rail({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] border-y border-line-soft max-sm:grid-cols-2">
      {children}
    </div>
  );
}

export function Cell({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col border-l border-line-soft px-5 pt-4.5 pb-4.5 first:border-l-0 first:pl-0 max-sm:px-4 max-sm:odd:border-l-0 max-sm:odd:pl-0 max-sm:[&:nth-child(n+3)]:border-t max-sm:[&:nth-child(n+3)]:border-line-soft">
      <p className="font-mono text-[10.5px] tracking-[0.07em] text-ink-3 uppercase">{label}</p>

      <p className="mt-2.5 font-display text-[30px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink">
        {value}
      </p>

      {sub && <p className="mt-auto pt-1.5 font-mono text-[11px] text-ink-3">{sub}</p>}
    </div>
  );
}
