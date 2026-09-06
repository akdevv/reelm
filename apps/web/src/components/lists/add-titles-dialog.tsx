import { useEffect, useRef, useState } from "react";
import type { SearchResult } from "@reelm/shared";
import { LuCheck, LuSearch } from "react-icons/lu";

import SearchResults from "@/components/archive/add-title/search-results";
import Dialog, { DialogHeader } from "@/components/ui/dialog";
import Spinner from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const SEARCH_DELAY = 220;

/**
 * Put titles in a list, straight off TMDB.
 *
 * The dialog stays open after each add, because filling a list is a run of them — the
 * added keys are held here so the same search can be picked over without adding twice,
 * and one refresh of the page behind happens on close rather than per title.
 */
export default function AddTitlesDialog({
  open,
  listName,
  already,
  onClose,
  onAdd,
}: {
  open: boolean;
  listName: string;
  /** What the list already holds, so a repeat pick reads as done rather than as new. */
  already: string[];
  onClose: () => void;
  onAdd: (tmdbKey: string) => Promise<void>;
}) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [adding, setAdding] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { data, error, loading } = useApi(
    (signal) => (query ? api.tmdb.search(query, 1, signal) : Promise.resolve([])),
    [query],
  );
  const inList = new Set([...already, ...added]);
  // What the list already holds drops out of the results, so the count in the header is
  // the only place an add is reported and the cursor never lands on a title twice.
  const results = (data ?? []).filter((result) => !inList.has(result.tmdbKey));
  const activeIndex = cursor < results.length ? cursor : 0;

  useEffect(() => () => clearTimeout(timer.current), []);

  const close = () => {
    clearTimeout(timer.current);
    setInput("");
    setQuery("");
    setAdded([]);
    setErrorMessage(null);
    onClose();
  };

  const search = (value: string) => {
    setInput(value);
    setCursor(0);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuery(value.trim()), SEARCH_DELAY);
  };

  const pick = async (result: SearchResult) => {
    if (adding || inList.has(result.tmdbKey)) return;
    setAdding(result.tmdbKey);
    setErrorMessage(null);
    try {
      await onAdd(result.tmdbKey);
      setAdded((keys) => [...keys, result.tmdbKey]);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "could not add that title");
    } finally {
      setAdding(null);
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
      void pick(results[activeIndex]);
    }
  };

  const searching = loading || (input.trim() !== query && Boolean(input.trim()));

  return (
    <Dialog open={open} onClose={close} label="Add titles" className="w-140">
      <DialogHeader title={`Add to ${listName}`} onClose={close} />

      <div onKeyDown={onKeyDown} className="flex flex-col">
        <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5">
          {searching ? (
            <Spinner className="size-4 flex-none" />
          ) : (
            <LuSearch
              size={16}
              strokeWidth={2.1}
              aria-hidden="true"
              className="flex-none text-ink-3"
            />
          )}

          <input
            autoFocus
            value={input}
            onChange={(event) => search(event.target.value)}
            placeholder="Search a film or show…"
            aria-label="Search TMDB"
            autoComplete="off"
            spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-[15px] text-ellipsis text-ink outline-none placeholder:text-ink-3"
          />

          {added.length > 0 && (
            <span className="flex flex-none items-center gap-1.5 font-mono text-[11px] text-ink-3">
              <LuCheck size={12} strokeWidth={2.4} aria-hidden="true" />
              {added.length} added
            </span>
          )}
        </div>

        <div className="max-h-[min(56vh,420px)] overflow-y-auto p-2 scrollbar-thin">
          <SearchResults
            results={results}
            query={query}
            searching={searching}
            error={errorMessage ?? error}
            activeIndex={activeIndex}
            disabled={!!adding}
            // A list holds titles you have never archived, so nothing here is "already
            // yours" — what the list already holds is filtered out above instead.
            owned={{}}
            onHover={setCursor}
            onPick={(result) => void pick(result)}
          />
        </div>
      </div>
    </Dialog>
  );
}
