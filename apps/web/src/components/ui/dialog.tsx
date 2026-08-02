import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * A native <dialog>: the browser owns the backdrop, the focus trap and Escape.
 * All this adds is React's open prop, a click-outside, and the open transition.
 */
export default function Dialog({
  open,
  onClose,
  label,
  className = "w-[560px]",
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // A text drag that ends outside must not count as an outside click.
  const downOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onPointerDown={(event) => {
        downOnBackdrop.current = event.target === ref.current;
      }}
      onClick={(event) => {
        if (downOnBackdrop.current && event.target === ref.current) onClose();
      }}
      /* Preflight zeroes the UA's `margin: auto`, which is what centres a modal dialog. */
      className={`m-auto max-w-[94vw] scale-[0.98] rounded-md border border-line bg-surface p-0 text-ink opacity-0 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.75)] transition-[opacity,scale,overlay,display] duration-150 ease-out transition-discrete backdrop:bg-black/65 backdrop:opacity-0 backdrop:backdrop-blur-[2px] backdrop:transition-[opacity,overlay,display] backdrop:duration-150 open:scale-100 open:opacity-100 open:backdrop:opacity-100 starting:open:scale-[0.98] starting:open:opacity-0 starting:open:backdrop:opacity-0 ${className}`}
    >
      {children}
    </dialog>
  );
}
