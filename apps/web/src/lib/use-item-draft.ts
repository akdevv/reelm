import { useState } from "react";
import type { ItemDetail, Status } from "@reelm/shared";

import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

export interface Draft {
  status: Status;
  liked: boolean | null;
  score: number | null;
  tags: string[];
  /** Free text, yours. Empty rather than null so a textarea can hold it. */
  note: string;
  /** A film's viewing day, `YYYY-MM-DD`. Optional: most people won't remember it. */
  watchedOn: string | null;
}

/** The day on a film's watch row, if it has one. Shows are dated per episode instead. */
export const filmDay = (detail: ItemDetail) =>
  detail.type === "film"
    ? (detail.watches.find((w) => w.season === null && w.episode === null)?.watchedOn ?? null)
    : null;

/** What the API wants: an empty note is no note. */
export const toInput = (patch: Partial<Draft>) => ({
  ...patch,
  ...(patch.note !== undefined ? { note: patch.note.trim() || null } : {}),
});

/**
 * Loads one item and holds the edits as a patch on top of it, so what gets PATCHed
 * is exactly what changed and an untouched field can never overwrite itself. Seasons
 * are the exception: they are a server-side bulk write, so they save as you toggle
 * and `reload` pulls the item (and the status the server derived) back down.
 */
export function useItemDraft(id: number, user?: string) {
  const [stamp, setStamp] = useState(0);
  const [patch, setPatch] = useState<Partial<Draft>>({});
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  // Id 0 is "no row to load" — the title page in preview mode, reading a title nobody has
  // archived. Asking for item 0 would be a 404 on every one of those page loads.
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
   * Whether the draft actually differs from what the server holds — not whether a field
   * was touched. Pressing "Watched" when the title is already watched writes a key into
   * the patch and lit Save up for a save that would change nothing, which is a promise
   * of unsaved work where there is none.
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

  /** Runs a write, keeping the dialog honest about failures instead of closing on one. */
  const run = async (write: () => Promise<unknown>, after: () => void) => {
    if (busy) return;
    setBusy(true);
    setFailed(null);
    try {
      await write();
      after();
    } catch (cause) {
      setFailed(cause instanceof Error ? cause.message : "that didn't save");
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
     * Pull the item back down after a season write. Unsaved verdict, score and tags
     * survive it; only status is dropped, because the server just re-derived that one
     * from the watch rows and its answer beats a stale edit.
     */
    reload: () => {
      setPatch((previous) => {
        const kept = { ...previous };
        delete kept.status;
        return kept;
      });
      setStamp((n) => n + 1);
    },
    /**
     * A dialog closes on save, but a page stays open — so the patch is dropped and the
     * item pulled back down, leaving Save spent rather than permanently lit.
     */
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
