import { useRef, useState } from "react";
import { LuPlus } from "react-icons/lu";
import FilterBar from "@/components/archive/toolbar/filter-bar";
import Search from "@/components/archive/toolbar/search";
import {
  EMPTY_FILTERS,
  EMPTY_QUERY,
  type ArchiveQuery,
  type View,
} from "@/components/archive/toolbar/query";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useImport } from "@/lib/use-import";

const unique = (values: string[]) => [...new Set(values)].sort();

type ToolbarProps = {
  /** Initial filters from the URL, read once at mount. */
  initial?: ArchiveQuery;
  total: number;
  view: View;
  onView: (view: View) => void;
  onChange: (query: ArchiveQuery) => void;
  onAdd: () => void;
  /** Whose archive is shown. Someone else's is read-only. */
  user?: string;
};

export default function Toolbar({
  initial = EMPTY_QUERY,
  total,
  view,
  onView,
  onChange,
  onAdd,
  user,
}: ToolbarProps) {
  const [query, setQuery] = useState<ArchiveQuery>(initial);
  const queryRef = useRef(query);

  const { locked } = useImport();
  const genres = useApi((signal) => api.meta.genres(signal), []);
  const tags = useApi((signal) => api.items.tags(signal, user), [user]);

  const updateQuery = (patch: Partial<ArchiveQuery>) => {
    const next = { ...queryRef.current, ...patch };
    queryRef.current = next;
    setQuery(next);
    onChange(next);
  };

  return (
    <search className="relative -mx-4 mb-6 block px-4 pb-3 after:absolute after:inset-x-4 after:bottom-0 after:h-px after:bg-line sm:-mx-7 sm:px-7 sm:after:inset-x-7">
      <div className="mb-2.5 flex items-center gap-2 sm:mb-3 sm:gap-3">
        <Search
          initial={initial.q}
          onChange={(q) => updateQuery({ q })}
          placeholder={user ? `Search @${user}'s archive…` : undefined}
        />
        {!user && (
          <Button
            size="lg"
            onClick={onAdd}
            disabled={locked}
            title={locked ? "Paused while an import runs" : undefined}
            className="gap-2 pr-3.5 pl-4 font-medium sm:pl-5"
          >
            <LuPlus size={16} strokeWidth={2} aria-hidden="true" className="-ml-0.5" />
            Add title
            <kbd className="ml-0.5 hidden items-center gap-px rounded-[6px] bg-accent-ink/12 px-2 py-1.5 font-ui text-[12px] leading-none text-accent-ink/85 sm:flex">
              <span className="text-[12px] font-semibold">⌘</span>K
            </kbd>
          </Button>
        )}
      </div>

      <FilterBar
        value={query}
        onChange={updateQuery}
        onClear={() => updateQuery(EMPTY_FILTERS)}
        total={total}
        view={view}
        onView={onView}
        genres={unique((genres.data ?? []).map((row) => row.genre))}
        tags={unique((tags.data ?? []).map((row) => row.tag))}
      />
    </search>
  );
}
