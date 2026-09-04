import type { ReactNode } from "react";

/**
 * A keycap. Three of these were drawn by hand at three sizes; the shape is shared and the
 * ground is not — one sits inside a filled button, one on the page, one in a dialog — so
 * the caller supplies the ground and nothing else.
 */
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
