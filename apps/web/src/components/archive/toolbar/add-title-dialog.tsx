import { useEffect, useRef, useState } from "react";
import type { Item, SearchResult } from "@reelm/shared";

import { LuSearch } from "react-icons/lu";

import Dialog from "@/components/ui/dialog";
import Poster from "@/components/archive/poster";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/**
 * Search TMDB, pick one, and it lands in the archive. The pick is handed back so
 * the page can open the film or show dialog on the row that was just created —
 * adding and rating stay two separate decisions.
 */
export default function AddTitleDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  onAdded: (item: Item) => void;
}) {
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { data, error, loading } = useApi(
    (signal) => (q ? api.tmdb.search(q, 1, signal) : Promise.resolve([])),
    [q],
  );
  const results = data ?? [];
  // The results can shrink under a cursor parked further down.
  const active = cursor < results.length ? cursor : 0;

  useEffect(() => () => clearTimeout(timer.current), []);

  // Every way out lands here, so reopening starts clean rather than on the last search.
  const close = () => {
    setTyped("");
    setQ("");
    setFailed(null);
    onClose();
  };

  const search = (value: string) => {
    setTyped(value);
    setCursor(0);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQ(value.trim()), 220);
  };

  const pick = async (result: SearchResult) => {
    if (saving) return;
    setSaving(true);
    setFailed(null);
    try {
      // A tmdbKey already in the archive comes back as the existing row, never a second one.
      onAdded(await api.items.create({ tmdbKey: result.tmdbKey }));
      close();
    } catch (cause) {
      setFailed(cause instanceof Error ? cause.message : "could not add that title");
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((n) => (n + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((n) => (n - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      void pick(results[active]);
    }
  };

  const note = failed ?? error ?? (!q ? "Type a title to search TMDB." : null);

  return (
    <Dialog open={open} onClose={close} label="Add a title">
      <div onKeyDown={onKeyDown}>
        <div className="flex items-center gap-2.5 border-b border-line-soft px-3.5 py-3">
          <LuSearch
            size={15}
            strokeWidth={2.1}
            aria-hidden="true"
            className="flex-none text-ink-3"
          />
          <input
            value={typed}
            onChange={(event) => search(event.target.value)}
            placeholder="Search a film or show…"
            aria-label="Search TMDB"
            autoComplete="off"
            spellCheck={false}
            disabled={saving}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3"
          />
          <kbd className="flex-none rounded-[4px] border border-line-soft px-1.5 py-0.5 font-mono text-[11px] text-ink-3">
            esc
          </kbd>
        </div>

        <div className="max-h-[min(56vh,420px)] overflow-y-auto p-1.5">
          {note ? (
            <p className="px-4 py-7 text-center text-[13px] text-ink-2">{note}</p>
          ) : loading ? (
            <p className="px-4 py-7 text-center text-[13px] text-ink-3">Searching…</p>
          ) : results.length === 0 ? (
            <p className="px-4 py-7 text-center text-[13px] text-ink-2">No matches.</p>
          ) : (
            <ul>
              {results.map((result, index) => (
                <li key={result.tmdbKey}>
                  <button
                    type="button"
                    disabled={saving}
                    onMouseMove={() => index !== active && setCursor(index)}
                    onClick={() => void pick(result)}
                    className={`flex w-full items-center gap-2.5 rounded-[7px] p-1.5 text-left outline-none transition-colors duration-100 ease-out disabled:opacity-60 ${
                      index === active ? "bg-raised" : ""
                    }`}
                  >
                    <Poster
                      path={result.posterPath}
                      title={result.title}
                      size="w185"
                      monogram="text-[13px]"
                      className="w-9.5 flex-none rounded-[4px] border border-line-soft"
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-[13.5px] font-medium text-ink">
                        {result.title}
                      </span>
                      <span className="mt-px block font-mono text-[11px] text-ink-3">
                        {result.year ?? "—"} · {result.type === "show" ? "series" : "film"}
                      </span>
                    </span>
                    <span
                      className={`ml-auto flex-none pr-1 font-mono text-[11px] text-ink-3 ${
                        index === active ? "" : "opacity-0"
                      }`}
                    >
                      {saving ? "adding…" : "add ↵"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Dialog>
  );
}
