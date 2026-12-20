import type { ReactNode } from "react";

/** The mono caption used for field labels and fact labels. */
export const CAPTION = "font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase";

/** A caption over a control, with room on the right for a live value. */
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
