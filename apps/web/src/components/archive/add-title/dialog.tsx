import { useEffect, useRef, useState } from "react";
import type { Item, SearchResult } from "@reelm/shared";

import { LuSearch } from "react-icons/lu";

import NewTake from "@/components/archive/add-title/new-take";
import SearchResults from "@/components/archive/add-title/search-results";
import Dialog from "@/components/ui/dialog";
import Kbd from "@/components/ui/kbd";
import Spinner from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { toInput, type Draft } from "@/lib/use-item-draft";
import { useApi } from "@/lib/use-api";

const SEARCH_DELAY = 220;

type AddTitleDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdded: (item: Item) => void;
};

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

  // Which of these are already yours. Asked per page of results, so the answer stays
  // small however big the archive is, and it never blocks the list from rendering.
  const keys = results.map((result) => result.tmdbKey).join(",");
  const { data: owned } = useApi(
    (signal) => api.items.have(keys ? keys.split(",") : [], signal),
    [keys],
  );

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
    if (saving || owned?.[result.tmdbKey]) return;
    setErrorMessage(null);
    setPicked(result);
  };

  /** One write, with your verdict already on it. */
  const handleSave = async (draft: Draft) => {
    if (saving || !picked) return;
    setSaving(true);
    setErrorMessage(null);
    try {
      const item = await api.items.create({ tmdbKey: picked.tmdbKey, ...toInput(draft) });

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
        <NewTake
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

            <Kbd className="bg-raised text-[10px] tracking-wide text-ink-3 uppercase inset-ring-1 inset-ring-ink/5">
              esc
            </Kbd>
          </div>

          <div className="max-h-[min(56vh,420px)] overflow-y-auto p-2 scrollbar-thin">
            <SearchResults
              results={results}
              query={query}
              searching={isSearching}
              error={errorMessage ?? error}
              activeIndex={activeIndex}
              disabled={saving}
              owned={owned ?? {}}
              onHover={setCursor}
              onPick={handlePick}
            />
          </div>
        </div>
      )}
    </Dialog>
  );
}
