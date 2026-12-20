import type { ReactNode } from "react";

/**
 * The small label used everywhere: a status, a verdict, a keyword. Accent for your own
 * answers, muted for everything else.
 */
export function Chip({
  icon,
  tone = "accent",
  size = "md",
  children,
}: {
  icon?: ReactNode;
  tone?: "accent" | "muted";
  size?: "sm" | "md";
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex flex-none items-center gap-1.5 rounded-[5px] border px-2.5 font-mono text-[11px] whitespace-nowrap ${
        size === "sm" ? "h-6.5" : "h-7"
      } ${
        tone === "muted"
          ? "border-line-soft bg-raised text-ink-3"
          : "border-accent/40 bg-accent-wash text-accent-text"
      }`}
    >
      {icon && (
        <span aria-hidden="true" className="flex-none opacity-75">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}

/** A small outlined button for section headings ("Mark all"). */
export const CHIP_BUTTON =
  "inline-flex h-7 flex-none cursor-pointer items-center gap-1.5 rounded-[5px] border border-line-soft bg-raised px-2.5 font-mono text-[11px] whitespace-nowrap text-ink-3 outline-none transition-[color,border-color,transform] duration-150 ease-out hover:border-line hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] motion-reduce:transition-none";

export function ChipButton({
  disabled,
  onClick,
  children,
}: {
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={CHIP_BUTTON}>
      {children}
    </button>
  );
}
