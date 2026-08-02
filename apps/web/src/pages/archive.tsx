import { useEffect, useState } from "react";
import type { ItemRow, ItemType } from "@reelm/shared";

import {
  AddTitleDialog,
  ArchiveToolbar,
  CompactRow,
  EmptyState,
  EMPTY_QUERY,
  FilmDialog,
  isNarrowed,
  MediaCard,
  readView,
  ShowDialog,
  useArchiveItems,
  type ArchiveQuery,
  type View,
} from "@/components/archive";

const GRID = "grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-x-4.5 gap-y-6";

export default function Archive() {
  const [query, setQuery] = useState<ArchiveQuery>(EMPTY_QUERY);
  const [view, setView] = useState<View>(readView);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{ id: number; type: ItemType } | null>(null);
  // The toolbar owns the filters, so resetting them means remounting it.
  const [toolbarKey, setToolbarKey] = useState(0);

  const { items: loaded, total, error, loading, sentinel, reload } = useArchiveItems(query);

  // TEMP — remove: `?empty=1` forces the empty state so it can be looked at.
  const items = new URLSearchParams(window.location.search).has("empty") ? [] : loaded;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      // One modal at a time: never stack the add dialog on an open item.
      setEditing((open) => {
        if (!open) setAdding(true);
        return open;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const edit = (item: Pick<ItemRow, "id" | "type">) => setEditing({ id: item.id, type: item.type });

  const clearAll = () => {
    setQuery(EMPTY_QUERY);
    setToolbarKey((n) => n + 1);
  };

  return (
    <section>
      <title>Your archive | Reelm.</title>
      <meta
        name="description"
        content="Every film and show you have watched — what you finished, what you thought of it, and what is still waiting."
      />

      <h1 className="sr-only">Archive</h1>

      {/* search and filters */}
      <ArchiveToolbar
        key={toolbarKey}
        total={total}
        view={view}
        onView={setView}
        onChange={setQuery}
        onAdd={() => setAdding(true)}
      />

      {/* add title dialog */}
      <AddTitleDialog
        open={adding}
        onClose={() => setAdding(false)}
        // Straight from the search into rating it — the row exists, but says nothing yet.
        onAdded={(item) => {
          reload();
          edit(item);
        }}
      />

      {/* A show has seasons to answer for, a film doesn't. */}
      {editing?.type === "film" && (
        <FilmDialog id={editing.id} onClose={() => setEditing(null)} onChanged={reload} />
      )}
      {editing?.type === "show" && (
        <ShowDialog id={editing.id} onClose={() => setEditing(null)} onChanged={reload} />
      )}

      {/* the archive itself, or whichever dead end it hit */}
      {error ? (
        <EmptyState kind="error" message={error} onRetry={reload} />
      ) : items.length > 0 ? (
        view === "compact" ? (
          <ul aria-label="Archive" className="flex flex-col border-t border-line-soft">
            {items.map((item) => (
              <CompactRow key={item.id} item={item} onOpen={() => edit(item)} />
            ))}
          </ul>
        ) : (
          <ul aria-label="Archive" className={GRID}>
            {items.map((item, index) => (
              <MediaCard key={item.id} item={item} index={index} onOpen={() => edit(item)} />
            ))}
          </ul>
        )
      ) : loading ? (
        <Skeleton />
      ) : isNarrowed(query) ? (
        <EmptyState kind="no-matches" onClear={clearAll} />
      ) : (
        <EmptyState kind="empty" onAdd={() => setAdding(true)} />
      )}

      {items.length > 0 && (
        <div ref={sentinel} className="mt-10 flex flex-col items-center gap-3">
          {loading && (
            <span
              aria-hidden="true"
              className="size-3.5 animate-spin rounded-full border border-line border-t-ink-3"
            />
          )}
          {/* Announces each page as it lands — the only cue that scrolling loaded more. */}
          <p role="status" className="font-mono text-[11px] text-ink-3">
            {items.length < total ? `${items.length} of ${total} titles` : `${total} titles`}
          </p>
        </div>
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <ul aria-busy="true" aria-label="Loading archive" className={GRID}>
      {Array.from({ length: 18 }, (_, index) => (
        <li key={index} className="flex animate-pulse flex-col gap-2.5">
          <div className="aspect-2/3 rounded-sm bg-surface" />
          <div className="h-3 w-4/5 rounded-[4px] bg-surface" />
          <div className="h-2.5 w-1/2 rounded-[4px] bg-surface" />
        </li>
      ))}
    </ul>
  );
}
