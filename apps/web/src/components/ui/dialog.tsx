import { useEffect, useRef, type ReactNode } from "react";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
};

/** A flick counts even when the drag was short — matches how a sheet feels on iOS. */
const FLICK_VELOCITY = 0.11;
const DISMISS_DISTANCE = 96;

/**
 * Centred dialog on desktop, bottom sheet on phones. The sheet is the same element —
 * only the entrance and the drag handle change, so every dialog gets this for free.
 */
export default function Dialog({
  open,
  onClose,
  label,
  className = "w-[560px]",
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startedOnBackdrop = useRef(false);
  const drag = useRef<{ y: number; at: number; moved: number } | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // A sheet dismissed mid-drag keeps its offset so the exit continues from the thumb;
    // reopening is where that offset gets wiped.
    if (open && !dialog.open) {
      dialog.style.transform = "";
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    startedOnBackdrop.current = event.target === dialogRef.current;
  };

  const handleClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (startedOnBackdrop.current && event.target === dialogRef.current) onClose();
  };

  // Drag lives on the handle strip alone, so it never fights the sheet's own scrolling.
  const onGrab = (event: React.PointerEvent) => {
    drag.current = { y: event.clientY, at: performance.now(), moved: 0 };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (dialogRef.current) dialogRef.current.style.transition = "none";
  };

  const onDrag = (event: React.PointerEvent) => {
    const start = drag.current;
    const dialog = dialogRef.current;
    if (!start || !dialog) return;
    // Upward drag is allowed but damped — a wall you can lean on beats a wall you hit.
    const delta = event.clientY - start.y;
    start.moved = delta > 0 ? delta : delta / 4;
    dialog.style.transform = `translateY(${start.moved}px)`;
  };

  const onRelease = () => {
    const start = drag.current;
    const dialog = dialogRef.current;
    drag.current = null;
    if (!start || !dialog) return;

    dialog.style.transition = "";

    const velocity = start.moved / (performance.now() - start.at);
    if (start.moved > DISMISS_DISTANCE || velocity > FLICK_VELOCITY) onClose();
    else dialog.style.transform = "";
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={`m-auto max-w-[94vw] scale-[0.98] rounded-md border border-line bg-surface p-0 text-ink opacity-0 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.75)] transition-[opacity,scale,translate,transform,overlay,display] duration-150 ease-out transition-discrete backdrop:bg-black/65 backdrop:opacity-0 backdrop:backdrop-blur-[2px] backdrop:transition-[opacity,overlay,display] backdrop:duration-150 open:scale-100 open:opacity-100 open:backdrop:opacity-100 starting:open:scale-[0.98] starting:open:opacity-0 starting:open:backdrop:opacity-0 max-sm:mx-0 max-sm:mt-auto max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:translate-y-full max-sm:scale-100 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:duration-300 max-sm:ease-drawer max-sm:open:translate-y-0 max-sm:starting:open:translate-y-full ${className}`}
    >
      {/* Phones only: something to grab, and the strip that listens for the flick. */}
      <div
        aria-hidden="true"
        onPointerDown={onGrab}
        onPointerMove={onDrag}
        onPointerUp={onRelease}
        onPointerCancel={onRelease}
        className="absolute inset-x-0 top-0 z-10 flex h-7 touch-none justify-center pt-2 sm:hidden"
      >
        <span className="h-1 w-9 rounded-full bg-ink/25" />
      </div>

      {children}
    </dialog>
  );
}
