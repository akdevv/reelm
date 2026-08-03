import { useEffect, useRef, useState } from "react";
import type { Item, SearchResult } from "@reelm/shared";

import { LuCornerDownLeft, LuFilm, LuSearch, LuTv } from "react-icons/lu";

import Dialog from "@/components/ui/dialog";
import Poster from "@/components/archive/poster";
import QuickAdd, { type QuickDraft } from "@/components/archive/toolbar/quick-add";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const SEARCH_DELAY = 220;

function Spinner({ className = "size-3.5" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${className} animate-spin rounded-full border border-line border-t-ink-3`}
    />
  );
}

type AddTitleDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdded: (item: Item) => void;
};

function SearchSkeleton() {
  return (
    <ul aria-busy="true" aria-label="Searching">
      {Array.from({ length: 5 }, (_, index) => (
        <li
          key={index}
          style={{ animationDelay: `${index * 60}ms` }}
          className="flex animate-pulse items-center gap-3 p-2"
        >
          <div className="aspect-2/3 w-10 flex-none rounded-[5px] bg-raised" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 rounded-[4px] bg-raised" style={{ width: `${70 - index * 8}%` }} />
            <div className="h-2.5 w-20 rounded-[4px] bg-raised/70" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AddTitleDialog({ open, onClose, onAdded }: AddTitleDialogProps) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // The title you chose off the list, waiting on what you have to say about it. Nothing
  // is written until that second step is saved, so backing out leaves no half-row behind.
  const [picked, setPicked] = useState<SearchResult | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const { data, error, loading } = useApi(
    (signal) => (query ? api.tmdb.search(query, 1, signal) : Promise.resolve([])),
    [query],
  );
  const results = data ?? [];
  const activeIndex = cursor < results.length ? cursor : 0;

  useEffect(() => () => clearTimeout(debounceTimerRef.current), []);

  const handleClose = () => {
    clearTimeout(debounceTimerRef.current);
    setInput("");
    setQuery("");
    setErrorMessage(null);
    setPicked(null);
    onClose();
  };

  /** Back to the list with the search intact — a mis-click should cost one keystroke. */
  const handleBack = () => {
    setPicked(null);
    setErrorMessage(null);
  };

  const handleSearch = (value: string) => {
    setInput(value);
    setCursor(0);
    clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => setQuery(value.trim()), SEARCH_DELAY);
  };

  const handlePick = (result: SearchResult) => {
    if (saving) return;
    setErrorMessage(null);
    setPicked(result);
  };

  /** One write, with your verdict already on it. */
  const handleSave = async (draft: QuickDraft) => {
    if (saving || !picked) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const item = await api.items.create({ tmdbKey: picked.tmdbKey, ...draft });

      // A show you have watched means you watched the episodes, not that a row says so —
      // and the archive counts hours off the seasons. Marking them is what makes the
      // status true. Seasons only exist after the create ingests TMDB's meta, hence the
      // second read. ponytail: one call per season, no bulk endpoint. Fine at TV sizes.
      if (item.type === "show" && draft.status === "watched") {
        const detail = await api.items.get(item.id);
        for (const season of detail.seasons ?? []) {
          if (season.season > 0) {
            await api.watch.season({ itemId: item.id, season: season.season, watched: true });
          }
        }
      }

      onAdded(item);
      handleClose();
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "could not add that title");
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    // The form owns its own keys once a title is picked.
    if (picked || !results.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setCursor((n) => (n + 1) % results.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setCursor((n) => (n - 1 + results.length) % results.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      handlePick(results[activeIndex]);
    }
  };

  const isSearching = loading || (input.trim() !== query && Boolean(input.trim()));

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      label={picked ? "Add this title" : "Add a title"}
      // Wider on the second step: the backdrop and synopsis need the room, and the two
      // form bays sit side by side rather than stacking into a column of chips.
      className={`bg-surface/78 backdrop-blur-2xl transition-[width] duration-200 ease-out ${
        picked ? "w-132 overflow-hidden" : "w-140"
      }`}
    >
      {picked ? (
        <QuickAdd
          result={picked}
          busy={saving}
          error={errorMessage}
          onBack={handleBack}
          onSave={(draft) => void handleSave(draft)}
        />
      ) : (
        <div onKeyDown={handleKeyDown} className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5">
            {isSearching ? (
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
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search a film or show…"
              aria-label="Search TMDB"
              autoComplete="off"
              spellCheck={false}
              disabled={saving}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ellipsis text-ink outline-none placeholder:text-ink-3"
            />

            <kbd className="flex-none rounded-[5px] bg-raised px-1.5 py-1 font-mono text-[10px] tracking-wide text-ink-3 uppercase inset-ring-1 inset-ring-ink/5">
              esc
            </kbd>
          </div>

          <div className="max-h-[min(56vh,420px)] overflow-y-auto p-2 scrollbar-thin">
            {errorMessage || error ? (
              <p className="px-4 py-9 text-center text-[13px] text-danger">
                {errorMessage ?? error}
              </p>
            ) : !query && !isSearching ? (
              <p className="px-4 py-9 text-center text-[13px] text-ink-3">
                Type a title to search TMDB.
              </p>
            ) : isSearching && results.length === 0 ? (
              <SearchSkeleton />
            ) : results.length === 0 ? (
              <p className="px-4 py-9 text-center text-[13px] text-ink-2">
                Nothing matched “{query}”.
              </p>
            ) : (
              <ul className={isSearching ? "opacity-50 transition-opacity duration-150" : ""}>
                {results.map((result, index) => {
                  const on = index === activeIndex;
                  return (
                    <li key={result.tmdbKey}>
                      <button
                        type="button"
                        disabled={saving}
                        onMouseMove={() => !on && setCursor(index)}
                        onClick={() => handlePick(result)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-sm p-2 text-left outline-none transition-colors duration-100 ease-out disabled:opacity-60 ${
                          on ? "bg-raised" : ""
                        }`}
                      >
                        <Poster
                          path={result.posterPath}
                          title={result.title}
                          size="w185"
                          monogram="text-[13px]"
                          className={`w-10 flex-none rounded-[5px] shadow-[0_1px_3px_rgba(0,0,0,0.28)] inset-ring-1 transition-[--tw-inset-ring-color] duration-100 ease-out ${
                            on ? "inset-ring-ink/15" : "inset-ring-ink/8"
                          }`}
                        />

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-medium text-ink">
                            {result.title}
                          </span>
                          <span className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-3">
                            {result.type === "show" ? (
                              <LuTv size={12} strokeWidth={2.2} aria-hidden="true" />
                            ) : (
                              <LuFilm size={12} strokeWidth={2.2} aria-hidden="true" />
                            )}
                            {result.type === "show" ? "Series" : "Film"}
                            {result.year && (
                              <>
                                <span aria-hidden="true" className="text-ink-3/50">
                                  ·
                                </span>
                                <span className="font-mono tabular-nums">{result.year}</span>
                              </>
                            )}
                          </span>
                        </span>

                        <span
                          className={`ml-auto flex flex-none items-center gap-1.5 rounded-[6px] bg-accent-wash px-2 py-1 text-[11px] font-medium tracking-[-0.01em] text-accent-text transition-opacity duration-100 ease-out inset-ring-1 inset-ring-accent/20 ${
                            on ? "opacity-100" : "opacity-0"
                          }`}
                        >
                          {saving ? (
                            <>
                              <Spinner className="size-3 border-accent-ink/30 border-t-accent-ink" />
                              Adding
                            </>
                          ) : (
                            <>
                              Add
                              <LuCornerDownLeft
                                size={13}
                                strokeWidth={2}
                                aria-hidden="true"
                                className="opacity-70"
                              />
                            </>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
