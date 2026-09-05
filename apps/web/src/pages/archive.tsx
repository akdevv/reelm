import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import {
  AddTitleDialog,
  Toolbar,
  EmptyState,
  EMPTY_QUERY,
  ErrorState,
  GridSkeleton,
  isNarrowed,
  MediaGrid,
  NoMatchesState,
  paramsFromQuery,
  queryFromParams,
  readView,
  type ArchiveQuery,
  type View,
} from "@/components/archive";
import { itemPath, profilePath } from "@/lib/paths";
import { SECTION_LINK } from "@/components/ui/section";
import { useArchiveItems } from "@/lib/use-archive-items";

export default function Archive() {
  // The address bar holds the filters, so a shelf of the archive can be linked to —
  // "?status=watching" off the front page, or anything you bookmark yourself.
  const [params, setParams] = useSearchParams();

  // ...and who it belongs to. A friend's archive is this page reading a different owner,
  // not a second page: same grid, same filters, minus everything that writes.
  const user = params.get("user") ?? undefined;
  const [query, setQuery] = useState<ArchiveQuery>(() => queryFromParams(params));
  const [view, setView] = useState<View>(readView);
  const [adding, setAdding] = useState(false);
  const [toolbarKey, setToolbarKey] = useState(0);
  const navigate = useNavigate();

  const { items, total, error, loading, sentinel, reload } = useArchiveItems({ ...query, user });

  useEffect(() => {
    if (user) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setAdding(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [user]);

  /** Replace, never push: narrowing a list is not a place you want Back to walk through. */
  const apply = (next: ArchiveQuery) => {
    setQuery(next);
    const params = paramsFromQuery(next);
    // Whose archive this is survives every filter — it is not one of them.
    if (user) params.set("user", user);
    setParams(params, { replace: true });
  };

  const clearAll = () => {
    apply(EMPTY_QUERY);
    setToolbarKey((n) => n + 1);
  };

  return (
    <section>
      <title>{user ? `@${user}'s archive | Reelm.` : "Your archive | Reelm."}</title>
      <meta
        name="description"
        content="Every film and show you have watched — what you finished, what you thought of it, and what is still waiting."
      />

      {user && (
        <header className="mb-1 flex items-baseline gap-3">
          <h1 className="font-display text-[32px] leading-none text-ink max-sm:text-[26px]">
            @{user}
            <span className="text-accent-text">.</span>
          </h1>
          <Link to={profilePath(user)} className={SECTION_LINK}>
            Their profile
          </Link>
        </header>
      )}

      <Toolbar
        key={toolbarKey}
        initial={query}
        total={total}
        view={view}
        onView={setView}
        onChange={apply}
        onAdd={() => setAdding(true)}
        onImported={reload}
        user={user}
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
          user={user}
        />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <GridSkeleton />
      ) : isNarrowed(query) ? (
        <NoMatchesState onClear={clearAll} />
      ) : user ? (
        <p className="my-16 text-center text-[14px] text-ink-2">
          @{user} has not archived anything yet.
        </p>
      ) : (
        <EmptyState onAdd={() => setAdding(true)} />
      )}
    </section>
  );
}
