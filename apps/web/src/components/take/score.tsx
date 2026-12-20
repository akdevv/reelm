import { useState } from "react";

const STEPS = Array.from({ length: 10 }, (_, index) => index + 1);

/** Bars climb with the number. */
const heightOf = (step: number, tallest: number) =>
  tallest * (0.34 + (0.66 * (step - 1)) / (STEPS.length - 1));

/** The number, tabular so it doesn't shift width while dragging. */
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
 * Ten tappable bars, for adding a title (there's no value to nudge yet). Hover previews
 * the bar.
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
            // Pressing the current score clears it.
            onClick={() => onChange(value === step ? null : step)}
            style={{ height: heightOf(step, 34) }}
            className="group/step relative flex-1 cursor-pointer rounded-[3px] outline-none disabled:cursor-default disabled:opacity-60"
          >
            {/* The hit area is the full column. */}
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

/** Read-only: ten bars filled to the score. */
export function ScoreBars({
  value,
  tallest = 21,
  className = "",
  "aria-label": label,
}: {
  value: number | null;
  tallest?: number;
  className?: string;
  /** Set when the bars are the only place the score appears. */
  "aria-label"?: string;
}) {
  return (
    // No width here: a caller's `w-26` would clash with `w-full` and CSS order would
    // decide.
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
