import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ImportJob } from "@reelm/shared";
import { toast } from "sonner";

import ImportDialog from "@/components/archive/toolbar/import-dialog";
import ImportPill from "@/components/archive/toolbar/import-pill";
import { api, ApiRequestError } from "@/lib/api";
import { ARCHIVE_CHANGED, ImportContext } from "@/lib/use-import";

/** Gaps between ticks. Artwork is paced so TMDB never sees a burst. */
const ROWS_GAP = 150;
const ART_GAP = 400;
/** Retry gap after a failed tick. */
const RETRY_GAP = 5_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const active = (job: ImportJob | null) => job?.phase === "rows" || job?.phase === "art";

/**
 * Keeps an import moving while you use the app. Any open tab ticks it; the server's cron
 * does it with no tab open.
 */
export default function ImportProvider({ children }: { children: ReactNode }) {
  const [job, setJob] = useState<ImportJob | null>(null);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const phase = useRef<ImportJob["phase"] | null>(null);

  // Picks up an import started earlier, here or on another device.
  useEffect(() => {
    const controller = new AbortController();
    api.imports
      .current(controller.signal)
      .then(setJob)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const running = active(job);
  const jobId = job?.id;

  useEffect(() => {
    if (!running) return;
    let stopped = false;

    void (async () => {
      let gap = 0;
      while (!stopped) {
        await sleep(gap);
        if (stopped) return;
        try {
          const next = await api.imports.tick();
          if (stopped) return;
          setJob(next);
          // New rows or posters: refresh whatever is on screen.
          if (next?.phase !== phase.current) window.dispatchEvent(new Event(ARCHIVE_CHANGED));
          phase.current = next?.phase ?? null;
          if (!active(next)) return;
          gap = next!.phase === "rows" ? ROWS_GAP : ART_GAP;
        } catch {
          gap = RETRY_GAP;
        }
      }
    })();

    return () => {
      stopped = true;
    };
  }, [running, jobId]);

  const start = useCallback((file: File) => {
    setOpen(true);
    setUploading(true);
    setUploadError(null);
    api.imports
      .start(file)
      .then((started) => {
        phase.current = started.phase;
        setJob(started);
      })
      .catch((cause: unknown) =>
        setUploadError(
          cause instanceof ApiRequestError ? cause.message : "That file could not be uploaded.",
        ),
      )
      .finally(() => setUploading(false));
  }, []);

  const change = useCallback((action: () => Promise<ImportJob | null>, failure: string) => {
    setBusy(true);
    action()
      .then((next) => {
        phase.current = next?.phase ?? null;
        setJob(next);
        window.dispatchEvent(new Event(ARCHIVE_CHANGED));
      })
      .catch(() => toast.error(failure))
      .finally(() => setBusy(false));
  }, []);

  const cancel = useCallback(
    () => change(api.imports.cancel, "Couldn't cancel the import. Try again."),
    [change],
  );
  const resume = useCallback(
    () => change(api.imports.resume, "Couldn't resume the import. Try again."),
    [change],
  );

  const dismiss = useCallback(() => {
    setOpen(false);
    setUploadError(null);
    if (!active(job)) {
      setJob(null);
      void api.imports.dismiss().catch(() => {});
    }
  }, [job]);

  return (
    <ImportContext
      value={{
        job,
        locked: job?.phase === "rows",
        uploading,
        uploadError,
        start,
        cancel,
        resume,
        busy,
        dismiss,
        open,
        setOpen,
      }}
    >
      {children}
      <ImportDialog />
      <ImportPill />
    </ImportContext>
  );
}
