import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Drawer } from "vaul";
import { LuArrowLeft, LuX } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/** True inside a phone sheet, which closes by swipe or backdrop instead of a ✕. */
const SheetContext = createContext(false);

type DialogProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  /** A bottom sheet on phones instead of a centred modal. */
  sheet?: boolean;
  /** Show the drag pill at the top of the sheet. */
  handle?: boolean;
  className?: string;
  children: ReactNode;
};

// Choose the presentation on open, so rotating the phone doesn't remount the form.
export default function Dialog(props: DialogProps) {
  const [wasOpen, setWasOpen] = useState(false);
  const [asSheet, setAsSheet] = useState(false);
  if (props.open !== wasOpen) {
    setWasOpen(props.open);
    if (props.open) setAsSheet(!!props.sheet && window.matchMedia("(width < 40rem)").matches);
  }

  return asSheet ? <MobileSheet {...props} /> : <NativeDialog {...props} />;
}

function MobileSheet({ open, onClose, label, handle, children }: DialogProps) {
  return (
    <Drawer.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      autoFocus
      shouldScaleBackground
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Drawer.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[calc(100dvh-3.5rem)] flex-col rounded-t-[22px] border-t border-line bg-surface text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_-24px_60px_-12px_rgb(0_0_0/0.6)] outline-none light:shadow-[0_-24px_60px_-12px_rgb(0_0_0/0.25)]"
        >
          <Drawer.Title className="sr-only">{label}</Drawer.Title>
          {handle && (
            <div
              aria-hidden="true"
              className="mx-auto mt-2.5 h-[5px] w-10 shrink-0 rounded-full bg-ink/20"
            />
          )}
          <SheetContext.Provider value={true}>
            <div className="min-h-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
              {children}
            </div>
          </SheetContext.Provider>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function NativeDialog({ open, onClose, label, className = "w-[560px]", children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const startedOnBackdrop = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    startedOnBackdrop.current = event.target === dialogRef.current;
  };

  const handleClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (startedOnBackdrop.current && event.target === dialogRef.current) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className={`m-auto scale-[0.98] rounded-md border border-line bg-surface p-0 text-ink opacity-0 shadow-[0_24px_70px_-20px_rgba(0,0,0,0.75)] transition-[opacity,scale,translate,transform,overlay,display] duration-150 ease-out transition-discrete backdrop:bg-black/65 backdrop:opacity-0 backdrop:backdrop-blur-[2px] backdrop:transition-[opacity,overlay,display] backdrop:duration-150 open:scale-100 open:opacity-100 open:backdrop:opacity-100 starting:open:scale-[0.98] starting:open:opacity-0 starting:open:backdrop:opacity-0 max-h-[calc(100dvh-2rem)] max-w-[calc(100vw-2rem)] ${className}`}
    >
      {children}
    </dialog>
  );
}

export function DialogClose({
  label = "Close",
  floating,
  back,
  disabled,
  onClick,
}: {
  label?: string;
  floating?: boolean;
  /** A step back, not a way out: an arrow instead of a ✕. */
  back?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const sheet = useContext(SheetContext);
  // In a sheet, swipe, backdrop and Escape close it; the button stays for screen readers.
  if (sheet && !back)
    return (
      <button type="button" onClick={onClick} disabled={disabled} className="sr-only">
        {label}
      </button>
    );
  const Icon = back ? LuArrowLeft : LuX;
  return (
    <Button
      variant="outline"
      size="icon-sm"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      // Floated over artwork when there's no header row.
      className={cn(
        "text-ink-3 hover:text-ink",
        floating && "absolute top-4 right-4 z-10 bg-canvas/55 backdrop-blur-md",
      )}
    >
      <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
    </Button>
  );
}

/** Title on the left, close on the right, a rule below. */
export function DialogHeader({
  title,
  busy,
  onClose,
}: {
  title: string;
  busy?: boolean;
  onClose: () => void;
}) {
  const sheet = useContext(SheetContext);
  return (
    <div
      className={`flex items-center gap-3 border-b border-line-soft/70 ${sheet ? "justify-center px-4 pt-4 pb-3" : "justify-between px-5 py-3 max-sm:px-4"}`}
    >
      <h2 className="min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-ink [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:[text-shadow:none]">
        {title}
      </h2>
      <DialogClose disabled={busy} onClick={onClose} />
    </div>
  );
}

/** Footer actions, ruled off; doesn't scroll with the body. */
export function DialogFooter({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex flex-none items-center justify-end gap-2 border-t border-line-soft px-4 py-3">
      {children}
    </div>
  );
}
