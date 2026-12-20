import type { ReactNode } from "react";

/** A keycap. The caller sets the background. */
export default function Kbd({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <kbd
      className={`inline-flex flex-none items-center rounded-[5px] px-1.5 py-0.5 font-mono text-[11px] leading-normal ${className}`}
    >
      {children}
    </kbd>
  );
}
