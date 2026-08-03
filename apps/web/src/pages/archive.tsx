import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import {
  AddTitleDialog,
  Toolbar,
  EmptyState,
  EMPTY_QUERY,
  ErrorState,
  isNarrowed,
  itemPath,
  MediaGrid,
  NoMatchesState,
  paramsFromQuery,
  queryFromParams,
  readView,
  useArchiveItems,
  type ArchiveQuery,
  type View,
} from "@/components/archive";

export default function Archive() {
  // The address bar holds the filters, so a shelf of the archive can be linked to —
  // "?status=watching" off the front page, or anything you bookmark yourself.
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState<ArchiveQuery>(() => queryFromParams(params));
  const [view, setView] = useState<View>(readView);
  const [adding, setAdding] = useState(false);
  const [toolbarKey, setToolbarKey] = useState(0);
  const navigate = useNavigate();

  const { items, total, error, loading, sentinel, reload } = useArchiveItems(query);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setAdding(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /** Replace, never push: narrowing a list is not a place you want Back to walk through. */
  const apply = (next: ArchiveQuery) => {
    setQuery(next);
    setParams(paramsFromQuery(next), { replace: true });
  };

  const clearAll = () => {
    apply(EMPTY_QUERY);
    setToolbarKey((n) => n + 1);
  };

  return (
    <section>
      <title>Your archive | Reelm.</title>
      <meta
        name="description"
        content="Every film and show you have watched — what you finished, what you thought of it, and what is still waiting."
      />

      <Toolbar
        key={toolbarKey}
        initial={query}
        total={total}
        view={view}
        onView={setView}
        onChange={apply}
        onAdd={() => setAdding(true)}
        onImported={reload}
      />

      {/* A freshly added title has nothing filled in yet, so go straight to its page. */}
      <AddTitleDialog
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={(item) => navigate(itemPath(item))}
      />

      {items.length > 0 ? (
        <MediaGrid
          items={items}
          view={view}
          total={total}
          loading={loading}
          error={error}
          sentinel={sentinel}
          onRetry={reload}
        />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <Skeleton />
      ) : isNarrowed(query) ? (
        <NoMatchesState onClear={clearAll} />
      ) : (
        <EmptyState onAdd={() => setAdding(true)} />
      )}
    </section>
  );
}

function Skeleton() {
  return (
    <ul
      aria-busy="true"
      aria-label="Loading archive"
      className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-x-4.5 gap-y-6"
    >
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
