import type { ItemType, Status } from "@reelm/shared";

import Poster from "@/components/common/poster";
import PosterWash from "@/components/common/poster-wash";
import TakeForm from "@/components/take/take-form";
import { Button } from "@/components/ui/button";
import Dialog, { DialogClose, DialogFooter } from "@/components/ui/dialog";
import type { Draft } from "@/lib/use-item-draft";

/** Edit your take, in the same form the add flow uses. */
export default function TakeDialog({
  open,
  title,
  posterPath,
  draft,
  kind,
  statuses,
  busy,
  dirty,
  error,
  edit,
  onClose,
  onSave,
}: {
  open: boolean;
  title: string;
  posterPath: string | null;
  draft: Draft;
  kind: ItemType;
  statuses: Status[];
  busy: boolean;
  dirty: boolean;
  error: string | null;
  edit: (change: Partial<Draft>) => void;
  /** Discards the draft. The caller resets it, since it owns it. */
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Dialog
      sheet
      open={open}
      onClose={onClose}
      label="Your take"
      className="w-132 overflow-clip bg-surface/78 backdrop-blur-2xl"
    >
      <div className="relative flex max-h-[88vh] flex-col">
        <PosterWash path={posterPath} className="h-40" />

        <div className="relative min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          <DialogClose floating disabled={busy} onClick={onClose} />

          <div className="flex items-end gap-4 px-5 pt-6 pb-5 max-sm:px-4 max-sm:pt-5">
            <Poster
              path={posterPath}
              title={title}
              size="w342"
              monogram="text-[24px]"
              className="w-28 flex-none rounded-sm shadow-card ring-1 ring-ink/10 max-sm:w-26"
            />
            <div className="min-w-0 flex-1 pr-8 pb-1 max-sm:pr-0">
              <p className="font-mono text-[11px] tracking-[0.14em] text-ink-3 uppercase">
                {kind === "film" ? "Film" : "Show"}
              </p>
              <h2 className="mt-1.5 line-clamp-3 font-display text-[34px] leading-[1.02] tracking-[-0.02em] text-balance text-ink [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] max-sm:text-[31px] light:[text-shadow:none]">
                {title}
              </h2>
            </div>
          </div>

          <div className="px-5 pb-5 max-sm:px-4">
            <TakeForm draft={draft} kind={kind} statuses={statuses} busy={busy} onChange={edit} />
          </div>
        </div>

        {error && (
          <p className="relative flex-none px-5 pt-3 text-[12.5px] text-danger" role="alert">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={busy || !dirty} onClick={onSave}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </div>
    </Dialog>
  );
}
