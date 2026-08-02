import { useState } from "react";

import { LuPlus } from "react-icons/lu";

import ArchiveFilters from "@/components/archive/toolbar/archive-filters";
import ArchiveSearch from "@/components/archive/toolbar/archive-search";
import {
  EMPTY_FILTERS,
  type ArchiveQuery,
  type Filters,
  type View,
} from "@/components/archive/toolbar/filters";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const unique = (values: string[]) => [...new Set(values)].sort();

/**
 * Everything that decides what the archive shows: the search box, the way in, and
 * the filter row. It owns that state — `onChange` is how the grid hears about it.
 */
export default function ArchiveToolbar({
  total = 0,
  view,
  onView,
  onChange,
  onAdd,
}: {
  total?: number;
  /* The view lives on the page, not here: clearing the filters remounts the
     toolbar, and how you chose to look at the grid has nothing to do with that. */
  view: View;
  onView: (view: View) => void;
  onChange?: (query: ArchiveQuery) => void;
  onAdd: () => void;
}) {
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [q, setQ] = useState("");

  // Filter vocabularies come from the archive itself — no registry to maintain.
  const genres = useApi((signal) => api.meta.genres(signal), []);
  const tags = useApi((signal) => api.items.tags(signal), []);

  // One funnel for both halves of the query, so the grid only ever hears the whole thing.
  const change = (next: Filters, query: string) => {
    setFilters(next);
    setQ(query);
    onChange?.({ ...next, q: query });
  };

  return (
    // <search> is the landmark for a filter bar; `block` covers browsers that don't know it.
    <search className="-mx-4 mt-8 mb-6 block border-b border-line-soft/70 px-4 pt-2 pb-3 sm:-mx-7 sm:px-7">
      <div className="mb-2.5 flex items-center gap-2.5">
        <ArchiveSearch onChange={(query) => change(filters, query)} />
        <Button
          size="lg"
          onClick={onAdd}
          className="shadow-[0_6px_18px_-8px] shadow-accent/60 hover:shadow-[0_10px_22px_-8px] hover:shadow-accent/70"
        >
          <LuPlus size={15} strokeWidth={2.6} aria-hidden="true" />
          Add title
          <kbd className="hidden font-mono text-[11px] opacity-50 sm:inline">⌘K</kbd>
        </Button>
      </div>

      <ArchiveFilters
        value={filters}
        onChange={(patch) => change({ ...filters, ...patch }, q)}
        onClear={() => change(EMPTY_FILTERS, q)}
        total={total}
        view={view}
        onView={onView}
        genres={unique((genres.data ?? []).map((row) => row.genre))}
        tags={unique((tags.data ?? []).map((row) => row.tag))}
      />
    </search>
  );
}
