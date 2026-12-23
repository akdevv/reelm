import { createContext, useContext } from "react";
import type { ImportJob } from "@reelm/shared";

/** Fired when an import writes, so on-screen lists reload. */
export const ARCHIVE_CHANGED = "reelm:archive-changed";

interface ImportState {
  job: ImportJob | null;
  /** Rows are being written: adding, editing and deleting are paused. */
  locked: boolean;
  /** The upload is in flight, or failed before a job existed. */
  uploading: boolean;
  uploadError: string | null;
  start: (file: File) => void;
  /** Stop a running import. It can be resumed for 15 minutes. */
  cancel: () => void;
  resume: () => void;
  /** Waiting on a cancel or resume. */
  busy: boolean;
  /** Clear a finished or stopped import; a stopped one can't be resumed after. */
  dismiss: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const ImportContext = createContext<ImportState | null>(null);

export function useImport() {
  const state = useContext(ImportContext);
  if (!state) throw new Error("useImport must be used inside <ImportProvider>");
  return state;
}

/** Progress: rows first, then artwork, each 0–100. */
export function progressOf(job: ImportJob) {
  if (job.phase === "art")
    return {
      percent: job.art.total ? Math.round((job.art.done / job.art.total) * 100) : 0,
      label: `Fetching artwork, ${job.art.done} of ${job.art.total}`,
    };
  if (job.phase === "rows")
    return {
      percent: job.total ? Math.round((job.done / job.total) * 100) : 0,
      label: `Importing ${job.done} of ${job.total}`,
    };
  if (job.phase === "done") return { percent: 100, label: "Import finished" };
  // Stopped: how far it got, over titles or artwork.
  const [done, total] =
    job.done < job.total ? [job.done, job.total] : [job.art.done, job.art.total];
  return {
    percent: total ? Math.round((done / total) * 100) : 0,
    label: job.phase === "cancelled" ? "Import cancelled" : "Import stopped",
  };
}
