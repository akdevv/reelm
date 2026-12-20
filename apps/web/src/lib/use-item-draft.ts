import { useState } from "react";
import type { ItemDetail, Status } from "@reelm/shared";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

export interface Draft {
  status: Status;
  liked: boolean | null;
  score: number | null;
  tags: string[];
  /** Empty rather than null, so a textarea can hold it. */
  note: string;
  /** A film's viewing day, `YYYY-MM-DD`. Optional. */
  watchedOn: string | null;
}

/** The date on a film's watch row. Shows are dated per episode. */
export const filmDay = (detail: ItemDetail) =>
  detail.type === "film"
    ? (detail.watches.find((w) => w.season === null && w.episode === null)?.watchedOn ?? null)
    : null;

/** An empty note is sent as no note. */
export const toInput = (patch: Partial<Draft>) => ({
  ...patch,
  ...(patch.note !== undefined ? { note: patch.note.trim() || null } : {}),
});

/**
 * Loads one item and keeps edits as a patch, so only changed fields are sent. Seasons
 * save on toggle; `reload` pulls the item back down.
 */
export function useItemDraft(id: number, user?: string) {
  const [stamp, setStamp] = useState(0);
  const [patch, setPatch] = useState<Partial<Draft>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  // Id 0 means no row (preview mode); don't fetch it.
  const { data, error, loading } = useApi(
    (signal) => (id ? api.items.get(id, signal, user) : Promise.resolve(null)),
    [id, stamp, user],
  );

  const draft: Draft | null = data && {
    status: patch.status ?? data.status,
    liked: patch.liked !== undefined ? patch.liked : data.liked,
    score: patch.score !== undefined ? patch.score : data.score,
    tags: patch.tags ?? data.tags,
    note: patch.note ?? data.note ?? "",
    watchedOn: patch.watchedOn !== undefined ? patch.watchedOn : filmDay(data),
  };

  const edit = (change: Partial<Draft>) => setPatch((previous) => ({ ...previous, ...change }));

  /**
   * True only when the draft differs from the server, not just when a field was touched.
   */
  const dirty =
    !!data &&
    !!draft &&
    (draft.status !== data.status ||
      draft.liked !== data.liked ||
      draft.score !== data.score ||
      draft.note.trim() !== (data.note ?? "") ||
      draft.watchedOn !== filmDay(data) ||
      draft.tags.length !== data.tags.length ||
      draft.tags.some((tag, index) => tag !== data.tags[index]));

  /** Runs a write; on failure the dialog stays open with the error. */
  const run = async (write: () => Promise<unknown>, after: () => void) => {
    if (busy) return;
    setBusy(true);
    setFailed(null);
    try {
      await write();
      after();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "That didn't save";
      setFailed(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return {
    detail: data as ItemDetail | null,
    draft,
    loading,
    error: failed ?? error,
    busy,
    dirty,
    edit,
    /** Throw the edits away and go back to what the server last said. */
    reset: () => setPatch({}),
    run,
    /**
     * Reload after a season write. Unsaved edits survive, except status, which the server
     * just re-derived.
     */
    reload: () => {
      setPatch((previous) => {
        const kept = { ...previous };
        delete kept.status;
        return kept;
      });
      setStamp((n) => n + 1);
    },
    /** Clears the patch and reloads, so Save turns off on a page that stays open. */
    save: (done?: () => void) =>
      run(
        () => api.items.update(id, toInput(patch)),
        () => {
          setPatch({});
          setStamp((n) => n + 1);
          done?.();
        },
      ),
    remove: (done: () => void) => run(() => api.items.remove(id), done),
  };
}
