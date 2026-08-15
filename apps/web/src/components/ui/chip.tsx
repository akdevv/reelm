import type { ReactNode } from "react";

/**
 * The small labelled object the whole app is built from: a status, a verdict, a keyword.
 * One height, one radius, one weight, so a row of them reads as one kind of thing.
 *
 * Accent is for your own answers — a status you set, a score you gave. Muted is for
 * everything supplied to you, and for an answer you have not given yet: an absence has no
 * business wearing the accent.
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

/**
 * The same object, pressable — what a section's heading hangs off its right end:
 * "All 24", "Mark all". Small and outlined, so the row of them down the page reads as one
 * control rather than four different people's buttons.
 */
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
