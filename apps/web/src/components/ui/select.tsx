import type { ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";

const ON = "border-accent/35 bg-accent-wash text-accent-text";
const OFF = "border-line-soft text-ink-2 hover:border-line hover:bg-raised/40 hover:text-ink";

/**
 * A native `<select>` with a mark on its left and our own chevron on its right.
 *
 * Native because it is the one control the platform already does better than anything we
 * would build: a phone gives it a wheel, a desktop gives it a real list, and neither needs
 * a keyboard model written from scratch. It lights up when it is holding a choice, so a
 * narrowed list says so without a separate count.
 */
export default function Select({
  label,
  icon,
  value,
  on,
  onChange,
  children,
}: {
  label: string;
  icon: ReactNode;
  value: string;
  /** Holding something other than its default. */
  on: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="group relative w-full lg:w-38">
      <span
        className={`pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 ${on ? "text-accent-text" : "text-ink-3"}`}
      >
        {icon}
      </span>

      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-9 w-full cursor-pointer appearance-none truncate rounded-sm border bg-surface pr-7 pl-7.5 text-[13px] font-medium tracking-[-0.01em] outline-none transition-colors duration-150 ease-out focus-visible:border-ink-3 lg:h-8 [&>option]:bg-surface [&>option]:font-normal [&>option]:text-ink ${on ? ON : OFF}`}
      >
        {children}
      </select>

      <LuChevronDown
        size={12}
        strokeWidth={2.4}
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors duration-150 ease-out ${on ? "text-accent-text/70" : "text-ink-3 group-hover:text-ink-2"}`}
      />
    </div>
  );
}
