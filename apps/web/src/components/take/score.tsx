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
