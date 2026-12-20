import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import AddTitleDialog from "@/components/archive/add-title/dialog";
import Toolbar from "@/components/archive/toolbar";
import EmptyState from "@/components/archive/states/empty";
import ErrorState from "@/components/archive/states/error";
import GridSkeleton from "@/components/archive/media-grid/skeleton";
import MediaGrid from "@/components/archive/media-grid";
import NoMatchesState from "@/components/archive/states/no-matches";
import {
  EMPTY_QUERY,
  isNarrowed,
  paramsFromQuery,
  queryFromParams,
  readView,
  type ArchiveQuery,
  type View,
} from "@/components/archive/toolbar/query";
import OwnerBar from "@/components/common/owner-bar";
import PageTitle from "@/components/common/page-title";
import { itemPath } from "@/lib/paths";
import { useArchiveItems } from "@/lib/use-archive-items";
import { useImport } from "@/lib/use-import";

export default function Archive() {
  // Filters live in the URL, so a shelf can be linked to.
  const [params, setParams] = useSearchParams();

  // And whose archive: a friend's is this page with a different owner, read-only.
  const user = params.get("user") ?? undefined;
  const [query, setQuery] = useState<ArchiveQuery>(() => queryFromParams(params));
  const [view, setView] = useState<View>(readView);
  const [adding, setAdding] = useState(false);
  // Adding is paused while an import writes rows; the pill says why.
  const { locked } = useImport();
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

  /** Replace, not push, so Back doesn't step through every filter. */
  const apply = (next: ArchiveQuery) => {
    setQuery(next);
    const params = paramsFromQuery(next);
    // The owner survives every filter change.
    if (user) params.set("user", user);
    setParams(params, { replace: true });
  };

  const clearAll = () => {
    apply(EMPTY_QUERY);
    setToolbarKey((n) => n + 1);
  };

  return (
    <section>
      <title>{user ? `@${user}'s archive · Reelm` : "Archive · Reelm"}</title>
      <meta
        name="description"
        content="Every film and show you've logged, with your scores, tags and notes."
      />

      {user ? (
        <div className="mb-7 max-sm:pt-[env(safe-area-inset-top)] sm:mb-11">
          <OwnerBar handle={user} />
        </div>
      ) : (
        <PageTitle>Archive</PageTitle>
      )}

      <Toolbar
        key={toolbarKey}
        initial={query}
        total={total}
        view={view}
        onView={setView}
        onChange={apply}
        onAdd={() => setAdding(true)}
        user={user}
      />

      {/* A new title has nothing filled in yet, so open its page. */}
      <AddTitleDialog
        open={adding && !locked}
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
