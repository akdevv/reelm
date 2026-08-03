import type { ReactNode } from "react";

import Dialog from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * The one thing worth stopping the page for.
 *
 * No icon: a red warning triangle on a dialog whose confirm button is already red said
 * the same thing twice, and the badge was the largest object in a box whose whole job is
 * one sentence. The words carry it, and the destructive button is never the one under
 * the cursor when it opens — Cancel is.
 */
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
      <div className="px-5 pt-5 pb-4 max-sm:pt-7">
        <h2 className="text-[15px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-ink-3">{body}</p>
      </div>

      <div className="flex items-center gap-2 border-t border-line-soft px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onCancel}
          className="ml-auto max-sm:h-10 max-sm:flex-1"
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          size="sm"
          disabled={busy}
          onClick={onConfirm}
          className="max-sm:h-10 max-sm:flex-1"
        >
          {busy ? busyLabel : confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
