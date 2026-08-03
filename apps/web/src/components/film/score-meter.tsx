import { useState } from "react";

const STEPS = Array.from({ length: 10 }, (_, index) => index + 1);

/** Bars climb with the number, so the shape reads as a scale before you read the digits. */
const heightOf = (step: number, tallest: number) =>
  tallest * (0.34 + (0.66 * (step - 1)) / (STEPS.length - 1));

/**
 * The number, plain. It was set in the display serif, which read as a pull-quote where
 * what it actually is is a reading off a dial — sans, tight, and tabular so it doesn't
 * shift width as you drag the slider through it.
 */
export function ScoreReadout({ value, size = "lg" }: { value: number | null; size?: "sm" | "lg" }) {
  return (
    <span className="flex items-baseline gap-0.5 leading-none font-semibold tracking-[-0.03em]">
      <span
        className={`tabular-nums ${size === "lg" ? "text-[26px]" : "text-[19px]"} ${
          value === null ? "text-ink-3/50" : "text-ink"
        }`}
      >
        {value ?? "–"}
      </span>
      <span className={`font-medium text-ink-3 ${size === "lg" ? "text-[13px]" : "text-[11px]"}`}>
        /10
      </span>
    </span>
  );
}

/**
 * The read-out, made pressable. On a title's own page a slider is right: the score is
 * already set and you are nudging it. Adding a title is the opposite — there is no value
 * yet and you know the one you want, so ten targets you hit once beat a handle you drag
 * to a position you then have to verify.
 *
 * Hover fills ahead of the pointer, so the bar you are about to commit to is drawn before
 * you commit to it.
 */
export function ScorePicker({
  value,
  disabled,
  onChange,
}: {
  value: number | null;
  disabled?: boolean;
  onChange: (score: number | null) => void;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value;

  return (
    <div
      role="group"
      aria-label="Score"
      onPointerLeave={() => setHover(null)}
      className="flex items-end gap-1"
    >
      {STEPS.map((step) => {
        const on = shown !== null && step <= shown;
        const previewing = hover !== null;

        return (
          <button
            key={step}
            type="button"
            disabled={disabled}
            aria-pressed={value === step}
            aria-label={`${step} out of 10`}
            onPointerEnter={() => setHover(step)}
            onFocus={() => setHover(step)}
            onBlur={() => setHover(null)}
            // Pressing the score you already gave takes it back.
            onClick={() => onChange(value === step ? null : step)}
            style={{ height: heightOf(step, 34) }}
            className="group/step relative flex-1 cursor-pointer rounded-[3px] outline-none disabled:cursor-default disabled:opacity-60"
          >
            {/* The hit area is the full column; the mark inside it is what you see. */}
            <span
              className={`absolute inset-0 rounded-[3px] transition-[background-color] duration-150 ease-out group-focus-visible/step:ring-2 group-focus-visible/step:ring-accent/50 motion-reduce:transition-none ${
                on
                  ? previewing && value !== null && step > value
                    ? "bg-accent/45"
                    : "bg-accent"
                  : "bg-line-soft group-hover/step:bg-line"
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

/** The read-out. Ten climbing bars, filled to the score — no interaction, by design. */
export function ScoreBars({
  value,
  tallest = 21,
  className = "",
  "aria-label": label,
}: {
  value: number | null;
  tallest?: number;
  className?: string;
  /** Give it one when the bars are the only place the score appears. */
  "aria-label"?: string;
}) {
  return (
    // No width of its own: `w-full` here and `w-26` from a caller are the same utility in
    // the same layer, and CSS order — not class order — would pick the winner.
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={`flex items-end gap-[3px] ${className}`}
    >
      {STEPS.map((step) => (
        <span
          key={step}
          style={{ height: heightOf(step, tallest) }}
          className={`flex-1 rounded-[2px] ${
            value !== null && step <= value ? "bg-accent" : "bg-line-soft"
          }`}
        />
      ))}
    </span>
  );
}

/** The thumb, twice — Chrome and Firefox each insist on their own pseudo-element. */
const THUMB = [
  "[&::-webkit-slider-thumb]:size-4.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-canvas [&::-webkit-slider-thumb]:bg-accent [&::-webkit-slider-thumb]:shadow-card [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-100 [&::-webkit-slider-thumb]:ease-out hover:[&::-webkit-slider-thumb]:scale-110 active:[&::-webkit-slider-thumb]:scale-95",
  "[&::-moz-range-thumb]:size-4.5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-canvas [&::-moz-range-thumb]:bg-accent",
  // Nothing is chosen yet, so the handle is a handle and not an answer.
  "data-[empty]:[&::-webkit-slider-thumb]:bg-line data-[empty]:[&::-moz-range-thumb]:bg-line",
].join(" ");

/**
 * The bars were the right picture of a score and the wrong way to set one: nothing about
 * them said "drag me". A visible handle on a filling track does, and being a native range
 * it drags, jumps to a tap, and answers the arrow keys without any of that being written.
 * The number itself is the caller's — the card sets a ScoreReadout at the end of the row.
 */
export default function ScoreSlider({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (score: number | null) => void;
}) {
  // The thumb travels between the ends, so the fill has to measure the same way.
  const filled = value === null ? 0 : ((value - 1) / (STEPS.length - 1)) * 100;

  return (
    <div className="flex w-full items-center">
      <div className="relative flex h-6 min-w-0 flex-1 items-center">
        <span
          aria-hidden="true"
          className="absolute inset-x-0 block h-1.5 overflow-hidden rounded-full bg-line-soft"
        >
          <span
            style={{ width: `${filled}%` }}
            className="block h-full rounded-full bg-accent transition-[width] duration-100 ease-out"
          />
        </span>

        <input
          type="range"
          min={1}
          max={10}
          step={1}
          // A range has no empty position; the muted thumb shows it, this says it.
          value={value ?? 1}
          data-empty={value === null ? "" : undefined}
          aria-label="Score"
          aria-valuetext={value === null ? "Not rated" : `${value} out of 10`}
          onChange={(event) => onChange(Number(event.target.value))}
          className={`relative w-full cursor-pointer appearance-none bg-transparent outline-none focus-visible:[&::-webkit-slider-thumb]:ring-2 focus-visible:[&::-webkit-slider-thumb]:ring-accent/50 ${THUMB}`}
        />
      </div>
    </div>
  );
}
