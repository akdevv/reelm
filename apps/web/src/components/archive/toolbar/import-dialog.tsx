import { useCallback, useEffect, useRef, useState } from "react";
import { LuCircleAlert, LuCircleCheck } from "react-icons/lu";
import { parseCsv, type ImportResult } from "@reelm/shared";

import { Button, Dialog, DialogFooter, DialogHeader } from "@/components/ui";
import { api } from "@/lib/api";

/**
 * Titles per request.
 *
 * D1 allows 1000 queries per Worker invocation and the import route spends about four on
 * each title: the upsert, a tag delete, a watch delete, and the watch inserts. A 281-row
 * file sent whole died on title 250 with everything before it already committed, because
 * there is no transaction to roll back. Forty leaves room for a title with an unusually
 * long history.
 */
const CHUNK = 40;

/**
 * Titles fetched from TMDB at once during the backfill.
 *
 * Each one is its own request, so the Worker's limits are not the constraint here — the
 * wait is. Sequentially, 281 titles is a couple of minutes of staring at a locked
 * dialog. Four at a time brings that under a minute without hammering TMDB.
 */
const ART_LANES = 4;

type Phase = "running" | "art" | "done" | "failed";

type Progress = {
  phase: Phase;
  done: number;
  total: number;
  created: number;
  updated: number;
  watches: number;
  skipped: ImportResult["skipped"];
  /** Titles whose metadata was fetched, and how many of them TMDB had nothing for. */
  art: number;
  artTotal: number;
  artFailed: number;
  error: string | null;
};

const START: Progress = {
  phase: "running",
  done: 0,
  total: 0,
  created: 0,
  updated: 0,
  watches: 0,
  skipped: [],
  art: 0,
  artTotal: 0,
  artFailed: 0,
  error: null,
};

/** A `tmdbKey` off an imported row, whatever shape the file wrote it in. */
function keyOf(row: unknown): string | null {
  if (!row || typeof row !== "object") return null;
  const { tmdbKey, id } = row as { tmdbKey?: unknown; id?: unknown };
  if (typeof tmdbKey === "string" && tmdbKey) return tmdbKey;
  // Legacy exports wrote "tmdb:movie:550" into `id`.
  if (typeof id === "string" && id.startsWith("tmdb:")) return id.slice(5);
  return null;
}

/** JSON exports are `{ exportedAt, items }`; a bare array is accepted too. */
function readFile(text: string, csv: boolean): unknown[] {
  if (csv) return parseCsv(text);

  const parsed: unknown = JSON.parse(text);
  if (Array.isArray(parsed)) return parsed;
  if (
    parsed &&
    typeof parsed === "object" &&
    Array.isArray((parsed as { items?: unknown }).items)
  ) {
    return (parsed as { items: unknown[] }).items;
  }
  throw new Error("Expected a list of titles, or an export with an `items` list.");
}

const chunks = <T,>(list: T[], size: number) =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, i) =>
    list.slice(i * size, i * size + size),
  );

/**
 * An import you can watch, and cannot walk away from half way.
 *
 * The file is split here rather than sent whole, so the run is a sequence of small
 * requests instead of one that outgrows the Worker. That is also what makes a progress
 * bar honest: each batch that returns is rows actually written.
 *
 * Every batch re-reads the archive before it writes, matching on `tmdbKey` and then on
 * title and year, so a title already filed is updated rather than added twice. Re-running
 * a file is safe, and so is retrying after a failure part-way through.
 */
export default function ImportDialog({
  file,
  onClose,
  onImported,
}: {
  file: File | null;
  onClose: () => void;
  onImported: () => void;
}) {
  const [progress, setProgress] = useState<Progress>(START);
  // The run outlives its own effect on a re-render, so it is what says whether to carry on.
  const runId = useRef(0);
  // Which file already started a run. StrictMode mounts effects twice in development,
  // and without this the same file imports twice at once: both runs delete a title's
  // tags and both write them back, and the loser dies on the primary key.
  const started = useRef<File | null>(null);

  const run = useCallback(
    async (chosen: File) => {
      const id = ++runId.current;
      setProgress(START);

      let items: unknown[];
      try {
        const csv = chosen.name.toLowerCase().endsWith(".csv");
        items = readFile(await chosen.text(), csv);
      } catch (cause) {
        setProgress({
          ...START,
          phase: "failed",
          error: cause instanceof Error ? cause.message : "That file could not be read.",
        });
        return;
      }

      if (!items.length) {
        setProgress({ ...START, phase: "failed", error: "That file has no titles in it." });
        return;
      }

      const batches = chunks(items, CHUNK);
      setProgress({ ...START, total: items.length });

      let wrote = false;
      for (const batch of batches) {
        if (runId.current !== id) return;
        try {
          const result = await api.data.importChunk(batch);
          wrote ||= result.created > 0 || result.updated > 0;
          setProgress((p) => ({
            ...p,
            done: p.done + batch.length,
            created: p.created + result.created,
            updated: p.updated + result.updated,
            watches: p.watches + result.watches,
            skipped: [...p.skipped, ...result.skipped],
          }));
        } catch (cause) {
          if (runId.current !== id) return;
          // Whatever landed before this batch is already in the archive. Say so, and
          // refresh anyway, rather than implying the whole run was lost.
          if (wrote) onImported();
          setProgress((p) => ({
            ...p,
            phase: "failed",
            error: cause instanceof Error ? cause.message : "The import stopped part-way.",
          }));
          return;
        }
      }

      if (runId.current !== id) return;
      if (wrote) onImported();

      // The metadata half. An import writes none of it, so without this every title
      // lands with no poster, no runtime and no genres — the rows are right and the
      // shelf looks broken. Only ever run here, off the back of an import: refetching
      // TMDB on an ordinary page load would be a request per title for nothing.
      const wanted = [...new Set(items.map(keyOf).filter((key): key is string => key !== null))];
      let missing: string[] = [];
      try {
        const held = new Set(await api.meta.keys());
        missing = wanted.filter((key) => !held.has(key));
      } catch {
        // The titles are in. Not knowing which need art is not worth failing the run
        // over — the archive is correct, it is just plain until this is run again.
        setProgress((p) => ({ ...p, phase: "done" }));
        return;
      }

      if (!missing.length) {
        setProgress((p) => ({ ...p, phase: "done" }));
        return;
      }

      setProgress((p) => ({ ...p, phase: "art", artTotal: missing.length }));

      // Lanes pulling off one shared queue, so a show with twelve seasons holds up its
      // own lane rather than a whole slice of the list.
      const queue = [...missing];
      const lane = async () => {
        for (let key = queue.shift(); key !== undefined; key = queue.shift()) {
          if (runId.current !== id) return;
          try {
            await api.meta.refresh(key);
            setProgress((p) => ({ ...p, art: p.art + 1 }));
          } catch {
            // One title TMDB cannot answer for is not a failed import.
            setProgress((p) => ({ ...p, art: p.art + 1, artFailed: p.artFailed + 1 }));
          }
        }
      };
      await Promise.all(Array.from({ length: ART_LANES }, lane));

      if (runId.current !== id) return;
      // Posters arrive on the rows already on screen, so the grid needs telling again.
      onImported();
      setProgress((p) => ({ ...p, phase: "done" }));
    },
    [onImported],
  );

  useEffect(() => {
    if (!file) {
      // A cancelled run is one whose id no longer matches; nothing to tear down.
      started.current = null;
      runId.current++;
      return;
    }
    if (started.current === file) return;
    started.current = file;
    run(file);
  }, [file, run]);

  const { phase, done, total, created, updated, watches, skipped, error } = progress;
  const { art, artTotal, artFailed } = progress;
  const fetching = phase === "art";
  // Locked through both halves: the metadata pass is as much a part of an import as the
  // rows are, and leaving half way is what leaves a shelf full of blank posters.
  const running = phase === "running" || fetching;
  const percent = fetching
    ? artTotal
      ? Math.round((art / artTotal) * 100)
      : 0
    : total
      ? Math.round((done / total) * 100)
      : 0;

  return (
    <Dialog
      open={file !== null}
      onClose={onClose}
      locked={running}
      label="Importing your archive"
      className="w-[460px]"
    >
      <DialogHeader title="Import" busy={running} onClose={onClose} />

      <div className="px-5 py-4 max-sm:px-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[13px] text-ink">
            {phase === "running" &&
              (total ? `Importing ${done} of ${total}…` : "Reading the file…")}
            {fetching && `Fetching artwork, ${art} of ${artTotal}…`}
            {phase === "done" && "Import finished."}
            {phase === "failed" && "Import stopped."}
          </p>
          {(total > 0 || artTotal > 0) && (
            <span className="font-mono text-[11px] text-ink-3 tabular-nums">{percent}%</span>
          )}
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total || 1}
          aria-valuenow={done}
          className="mt-2.5 h-1 overflow-hidden rounded-full bg-raised"
        >
          <div
            className={`h-full rounded-full transition-[width] duration-300 ease-out ${
              phase === "failed" ? "bg-danger" : "bg-accent"
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        {phase === "running" && (
          <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
            Keep this open until it finishes. Titles already in your archive are updated, never
            added twice.
          </p>
        )}

        {fetching && (
          <p className="mt-3 text-[11px] leading-relaxed text-ink-3">
            Your titles are already saved. This part fetches the posters, runtimes and genres, which
            an import does not carry.
          </p>
        )}

        {!running && !error && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-ink-2">
            <LuCircleCheck size={14} className="mt-px flex-none text-accent" aria-hidden="true" />
            <span>
              {created} added, {updated} updated, {watches} watches logged.
              {artTotal > 0 && ` Artwork fetched for ${art - artFailed} of ${artTotal}.`}
            </span>
          </p>
        )}

        {error && (
          <p className="mt-3 flex items-start gap-2 text-[12px] leading-relaxed text-danger">
            <LuCircleAlert size={14} className="mt-px flex-none" aria-hidden="true" />
            <span>
              {error} {done > 0 && `${created} added and ${updated} updated before it stopped.`}
            </span>
          </p>
        )}

        {/* Which titles, and why — a count alone leaves you with nothing to act on. */}
        {skipped.length > 0 && (
          <div className="mt-3 rounded-[6px] border border-line-soft/70 bg-raised/40">
            <p className="border-b border-line-soft/70 px-3 py-1.5 text-[11px] text-ink-3">
              {skipped.length} skipped
            </p>
            <ul className="max-h-40 overflow-y-auto px-3 py-2">
              {skipped.map((row, i) => (
                <li key={`${row.title}-${i}`} className="py-0.5 text-[11px] text-ink-2">
                  <span className="text-ink">{row.title}</span>
                  <span className="text-ink-3"> — {row.reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <DialogFooter>
        {phase === "failed" && file && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              started.current = file;
              run(file);
            }}
          >
            Try again
          </Button>
        )}
        <Button variant="secondary" size="sm" disabled={running} onClick={onClose}>
          {running ? "Importing…" : "Done"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
