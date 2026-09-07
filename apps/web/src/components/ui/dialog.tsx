import { useEffect, useRef, type ReactNode } from "react";
import { LuX } from "react-icons/lu";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  /**
   * Refuses every way out: backdrop, Escape and the sheet drag. For work that must not be
   * abandoned half done, like an import writing rows batch by batch. The close control is
   * a separate decision — pass `busy` to `DialogHeader` to grey it out.
   */
  locked?: boolean;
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
  locked = false,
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
    if (locked) return;
    if (startedOnBackdrop.current && event.target === dialogRef.current) onClose();
  };

  // Escape reaches a native dialog as `cancel`, ahead of `close`. Cancelling it there is
  // the only way to keep the key from dismissing the element out from under React.
  const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
    if (locked) event.preventDefault();
  };

  // Drag lives on the handle strip alone, so it never fights the sheet's own scrolling.
  const onGrab = (event: React.PointerEvent) => {
    if (locked) return;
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
      onCancel={handleCancel}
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

/** The dialog's own close control — a real button, not a floating glyph. */
export const DIALOG_CLOSE =
  "grid size-8 cursor-pointer place-items-center rounded-[7px] border border-line-soft/70 bg-canvas/55 text-ink-3 outline-none backdrop-blur-md transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-line hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] disabled:cursor-default disabled:opacity-50";

/** The same chip, floated over artwork where the dialog has no header rule to sit in. */
export const DIALOG_CLOSE_FLOATING = `absolute top-4 right-4 z-10 max-sm:top-7 ${DIALOG_CLOSE}`;

export function DialogClose({
  label = "Close",
  floating,
  disabled,
  onClick,
}: {
  label?: string;
  floating?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={floating ? DIALOG_CLOSE_FLOATING : DIALOG_CLOSE}
    >
      <LuX size={15} strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}

/**
 * A real title bar: what the dialog is on the left, the way out on the right, a rule
 * under both. A heading needs a line of its own — the close chip stops being a glyph
 * parked in a corner once it has that line to sit in.
 */
export function DialogHeader({
  title,
  busy,
  onClose,
}: {
  title: string;
  busy?: boolean;
  onClose: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line-soft/70 px-5 py-3 max-sm:px-4">
      <h2 className="min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-ink [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:[text-shadow:none]">
        {title}
      </h2>
      <DialogClose disabled={busy} onClick={onClose} />
    </div>
  );
}

/** Where the commit lives. Ruled off, and never scrolls with the body above it. */
export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex flex-none items-center justify-end gap-2 border-t border-line-soft px-4 py-3">
      {children}
    </div>
  );
}
