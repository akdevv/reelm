import type { ReactNode } from "react";

/**
 * The mono caption. It names a control, a bay on a spec sheet, a column of numbers — one
 * voice for "what this is", so a form field and a fact label are never two different
 * sizes of the same idea.
 */
export const CAPTION = "font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase";

/** The caption over a control, with room on its right for a live readout. */
export default function FieldLabel({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <span className={CAPTION}>{children}</span>
      {aside}
    </div>
  );
}
