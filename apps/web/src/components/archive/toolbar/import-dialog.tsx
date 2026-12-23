import { LuCircleAlert, LuCircleCheck } from "react-icons/lu";

import Dialog, { DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { progressOf, useImport } from "@/lib/use-import";

/** Import progress. Closing it doesn't stop the import; the pill keeps showing it. */
export default function ImportDialog() {
  const { job, open, setOpen, uploading, uploadError, cancel, resume, busy, dismiss } = useImport();
  const running = job?.phase === "rows" || job?.phase === "art";
  const progress = job ? progressOf(job) : null;
  const failed = job?.phase === "failed" || !!uploadError;
  const stopped = !uploadError && (job?.phase === "failed" || job?.phase === "cancelled");

  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      label="Importing your archive"
      className="w-[460px]"
    >
      <DialogHeader title="Import" busy={false} onClose={() => setOpen(false)} />

      <div className="px-5 py-4 max-sm:px-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[13px] text-ink">
            {uploading
              ? "Uploading the file…"
              : uploadError
                ? "Import didn't start."
                : `${progress?.label ?? ""}${running ? "…" : "."}`}
          </p>
          {progress && !uploading && !uploadError && (
            <span className="font-mono text-[11px] text-ink-3 tabular-nums">
              {progress.percent}%
            </span>
          )}
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress?.percent ?? 0}
          className="mt-2.5 h-1 overflow-hidden rounded-full bg-raised"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${
              failed ? "bg-danger" : "bg-accent"
            }`}
            style={{ width: `${uploading || uploadError ? 0 : (progress?.percent ?? 0)}%` }}
          />
        </div>

        {running && (
          <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
            {job.phase === "rows"
              ? "You can close this and keep browsing. Adding and editing titles is paused until your titles are in."
              : "Your titles are in. Posters, runtimes and genres are arriving in the background."}
          </p>
        )}

        {job?.phase === "done" && !uploadError && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-ink-2">
            <LuCircleCheck size={14} className="mt-px flex-none text-accent" aria-hidden="true" />
            <span>
              {job.created} added, {job.updated} updated, {job.watches} watches logged.
              {job.art.total > 0 &&
                ` Artwork fetched for ${job.art.done - job.art.failed} of ${job.art.total}.`}
            </span>
          </p>
        )}

        {job && stopped && (
          <p className="mt-3 text-[12px] leading-relaxed text-ink-2">
            {job.done} of {job.total} titles are in your archive and will stay there.
            {job.expiresAt &&
              ` You can resume until ${new Date(job.expiresAt).toLocaleTimeString(undefined, {
                hour: "numeric",
                minute: "2-digit",
              })}. After that, import the file again; nothing is added twice.`}
          </p>
        )}

        {failed && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-danger">
            <LuCircleAlert size={14} className="mt-px flex-none" aria-hidden="true" />
            <span>{uploadError ?? job?.error}</span>
          </p>
        )}

        {job && job.skipped.length > 0 && (
          <div className="mt-3 rounded-[6px] border border-line-soft/70 bg-raised/40">
            <p className="border-b border-line-soft/70 px-3 py-1.5 text-[11px] text-ink-3">
              {job.skipped.length} skipped
            </p>
            <ul className="max-h-40 overflow-y-auto px-3 py-2">
              {job.skipped.map((row, i) => (
                <li key={`${row.title}-${i}`} className="py-0.5 text-[11px] text-ink-2">
                  <span className="text-ink">{row.title}</span>
                  <span className="text-ink-3">: {row.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <DialogFooter>
        {running && !uploadError ? (
          <>
            <Button variant="ghost" size="sm" disabled={busy} onClick={cancel}>
              Cancel import
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
              Keep browsing
            </Button>
          </>
        ) : stopped ? (
          <>
            <Button variant="ghost" size="sm" disabled={busy} onClick={dismiss}>
              Discard
            </Button>
            <Button variant="secondary" size="sm" disabled={busy} onClick={resume}>
              Resume
            </Button>
          </>
        ) : (
          <Button variant="secondary" size="sm" disabled={uploading} onClick={dismiss}>
            Done
          </Button>
        )}
      </DialogFooter>
    </Dialog>
  );
}
