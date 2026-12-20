import type { ReactNode } from "react";

import Dialog from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Confirm a destructive action. Cancel has focus when it opens. */
export default function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Remove",
  busyLabel = "Removing…",
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog open={open} onClose={onCancel} label={title} className="w-[400px]">
      <div className="px-5 pt-5 pb-4">
        <h2 className="text-[15px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-3 max-sm:text-sm max-sm:text-ink-2">
          {body}
        </p>
      </div>

      <div className="flex items-center gap-2 border-t border-line-soft px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onCancel}
          className="ml-auto max-sm:h-11 max-sm:flex-1"
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          size="sm"
          disabled={busy}
          onClick={onConfirm}
          className="max-sm:h-11 max-sm:flex-1"
        >
          {busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
