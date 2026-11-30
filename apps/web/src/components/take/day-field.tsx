import { LuX } from "react-icons/lu";

import { today, yesterday } from "@/lib/day";

const QUICK =
  "h-9 cursor-pointer rounded-sm border px-3 text-[12.5px] outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/40 disabled:opacity-50";

/**
 * An optional day. Two taps cover nearly every real answer, the native picker covers
 * the rest, and leaving it alone is a perfectly good answer too — so there is always a
 * way back to "no date".
 */
export default function DayField({
  value,
  disabled,
  onChange,
}: {
  value: string | null;
  disabled?: boolean;
  onChange: (day: string | null) => void;
}) {
  const quick = (day: string, label: string) => (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={value === day}
      onClick={() => onChange(value === day ? null : day)}
      className={`${QUICK} ${
        value === day
          ? "border-accent/50 bg-accent/12 text-accent-text"
          : "border-line text-ink-2 hover:border-ink-3 hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {quick(today(), "Today")}
      {quick(yesterday(), "Yesterday")}
      <span className="relative">
        <input
          type="date"
          aria-label="Pick a day"
          value={value ?? ""}
          max={today()}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value || null)}
          className="h-9 rounded-sm border border-line bg-canvas/40 px-2.5 font-mono text-[12px] text-ink outline-none transition-colors duration-150 ease-out [color-scheme:dark] focus:border-ink-3 disabled:opacity-50 light:bg-surface light:[color-scheme:light]"
        />
      </span>
      {value && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          aria-label="Clear the date"
          className="grid size-9 cursor-pointer place-items-center rounded-sm text-ink-3 outline-none transition-colors duration-150 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40"
        >
          <LuX size={14} />
        </button>
      )}
    </div>
  );
}
