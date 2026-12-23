import { createPortal } from "react-dom";
import { LuCircleAlert, LuCircleCheck, LuX } from "react-icons/lu";

import Spinner from "@/components/ui/spinner";
import { progressOf, useImport } from "@/lib/use-import";
import { Button } from "@/components/ui/button";

/** Import progress in the corner, above the phone tab bar. Opens the dialog. */
export default function ImportPill() {
  const { job, open, setOpen, dismiss } = useImport();
  if (!job || open) return null;

  const { percent, label } = progressOf(job);
  const running = job.phase === "rows" || job.phase === "art";

  return createPortal(
    <div className="fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm sm:inset-x-auto sm:w-64 items-center gap-1 rounded-[10px] border border-line bg-surface py-1 pr-1 pl-3 shadow-card sm:right-6 sm:bottom-6">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-w-0 flex-1 flex-col gap-1.5 py-1.5 text-left outline-none"
      >
        <span className="flex items-center gap-2 text-[12px] text-ink">
          {running ? (
            <Spinner className="size-3 flex-none" />
          ) : job.phase === "done" ? (
            <LuCircleCheck size={13} className="flex-none text-accent" aria-hidden="true" />
          ) : (
            <LuCircleAlert size={13} className="flex-none text-danger" aria-hidden="true" />
          )}
          <span className="truncate">{label}</span>
        </span>
        {running && (
          <span className="block h-0.5 overflow-hidden rounded-full bg-raised">
            <span
              className="block h-full rounded-full bg-accent transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </span>
        )}
      </button>
      {/* A stopped import is resumed or discarded from the dialog. */}
      {job.phase === "done" && (
        <Button variant="ghost" size="icon-sm" onClick={dismiss} aria-label="Dismiss">
          <LuX size={14} aria-hidden="true" />
        </Button>
      )}
    </div>,
    document.body,
  );
}
