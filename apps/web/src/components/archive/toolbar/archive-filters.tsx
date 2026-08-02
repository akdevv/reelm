import type { ReactNode } from "react";
import {
  ITEM_TYPES,
  LIKED_FILTERS,
  SORTS,
  STATUSES,
  type LikedFilter,
  type Sort,
} from "@reelm/shared";
import { Link } from "react-router";

import { type Filters, type View, writeView } from "@/components/archive/toolbar/filters";

import { LuEllipsisVertical, LuLayoutGrid, LuList } from "react-icons/lu";

const SORT_LABELS: Record<Sort, string> = {
  added: "Recently added",
  score: "Highest rated",
  year: "Newest release",
  title: "A–Z",
};

const LIKED_LABELS: Record<LikedFilter, string> = {
  true: "Liked",
  false: "Disliked",
  none: "Unrated",
};

const sentence = (value: string) => value[0].toUpperCase() + value.slice(1);

const MENU_ITEM =
  "flex items-center gap-2 rounded-[6px] px-2 py-2 text-[13px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink [&>span]:ml-auto [&>span]:font-mono [&>span]:text-[10.5px] [&>span]:text-ink-3";

const SELECT =
  "h-8 cursor-pointer rounded-sm border border-line-soft bg-surface px-2 text-[13px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:border-line hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50";

/** A filter that is actually filtering must not look like one that is idle. */
const ON = "border-accent/40 text-accent-text";

function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
  accent,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (value: T) => void;
  /** Status is the archive's spine — its pressed state gets the accent, the rest stay grey. */
  accent?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-none rounded-sm border border-line-soft bg-surface p-0.5"
    >
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            title={option.title}
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={[
              "grid place-items-center rounded-[6px] px-2.5 py-1 text-[13px] whitespace-nowrap outline-none transition-[color,background-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96] motion-reduce:transition-none",
              on
                ? `bg-raised ${accent ? "text-accent-text" : "text-ink"}`
                : "text-ink-2 hover:text-ink",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export default function ArchiveFilters({
  value,
  onChange,
  onClear,
  total,
  view,
  onView,
  genres,
  tags,
}: {
  value: Filters;
  onChange: (patch: Partial<Filters>) => void;
  onClear: () => void;
  total: number;
  view: View;
  onView: (view: View) => void;
  genres: string[];
  tags: string[];
}) {
  const chooseView = (next: View) => {
    onView(next);
    writeView(next);
  };

  // Sort is a way of looking, not a way of narrowing, so it doesn't count as a filter.
  const active = [value.status, value.type, value.liked, value.genre, value.tag].filter(
    Boolean,
  ).length;

  return (
    // Rather than wrapping into four stacked lines, the row scrolls sideways on narrow screens.
    <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] sm:-mx-7 sm:px-7 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
      <Seg
        label="Watch status"
        accent
        value={value.status}
        onChange={(status) => onChange({ status })}
        options={[
          { value: "" as const, label: "All" },
          ...STATUSES.map((status) => ({ value: status, label: sentence(status) })),
        ]}
      />

      <Seg
        label="Format"
        value={value.type}
        onChange={(type) => onChange({ type })}
        options={[
          { value: "" as const, label: "All" },
          ...ITEM_TYPES.map((type) => ({
            value: type,
            label: type === "film" ? "Films" : "Shows",
          })),
        ]}
      />

      {/* A dropdown, not a fourth row of pills: the verdict is asked for far less
          often than status or format, and it was paying for four buttons of width. */}
      <select
        aria-label="Verdict"
        value={value.liked}
        onChange={(event) => onChange({ liked: event.target.value as Filters["liked"] })}
        className={`${SELECT} ${value.liked ? ON : ""}`}
      >
        <option value="">Any verdict</option>
        {LIKED_FILTERS.map((liked) => (
          <option key={liked} value={liked}>
            {LIKED_LABELS[liked]}
          </option>
        ))}
      </select>

      {/* Vocabularies come from the data itself — no registry to maintain. */}
      {genres.length > 0 && (
        <select
          aria-label="Genre"
          value={value.genre}
          onChange={(event) => onChange({ genre: event.target.value })}
          className={`${SELECT} ${value.genre ? ON : ""}`}
        >
          <option value="">All genres</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      )}

      {tags.length > 0 && (
        <select
          aria-label="Tag"
          value={value.tag}
          onChange={(event) => onChange({ tag: event.target.value })}
          className={`${SELECT} ${value.tag ? ON : ""}`}
        >
          <option value="">All tags</option>
          {tags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      )}

      <select
        aria-label="Sort"
        value={value.sort}
        onChange={(event) => onChange({ sort: event.target.value as Sort })}
        className={`${SELECT} ${value.sort === "added" ? "" : ON}`}
      >
        {SORTS.map((sort) => (
          <option key={sort} value={sort}>
            {SORT_LABELS[sort]}
          </option>
        ))}
      </select>

      {/* The row's own result: how much is left after all of the above, and the way out. */}
      <div className="ml-auto flex flex-none items-center gap-2 pl-2">
        <span className="font-mono text-[11px] whitespace-nowrap text-ink-3 tabular-nums">
          {total} {total === 1 ? "title" : "titles"}
        </span>
        {active > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="rounded-[6px] px-1.5 py-1 font-mono text-[11px] whitespace-nowrap text-accent-text outline-none transition-colors duration-150 ease-out hover:bg-accent-wash focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            clear {active}
          </button>
        )}
      </div>

      <Seg
        label="View"
        value={view}
        onChange={chooseView}
        options={[
          { value: "expanded" as const, label: <LuLayoutGrid size={14} />, title: "Poster view" },
          { value: "compact" as const, label: <LuList size={14} />, title: "Compact view" },
        ]}
      />

      {/* Native <details>, so open and close need no JS. */}
      <details className="group relative flex-none">
        <summary
          aria-label="Export"
          className="grid size-8 cursor-pointer list-none place-items-center rounded-sm border border-line-soft bg-surface text-ink-2 transition-[color,border-color,transform] duration-150 ease-out group-open:border-line group-open:text-ink hover:text-ink active:scale-[0.96] [&::-webkit-details-marker]:hidden"
        >
          <LuEllipsisVertical size={15} strokeWidth={2.2} aria-hidden="true" />
        </summary>

        {/* Scales out of the button it hangs from, not out of its own middle. */}
        <div className="absolute top-[calc(100%+6px)] right-0 z-30 hidden min-w-44 scale-95 origin-top-right rounded-md border border-line bg-surface p-1.5 opacity-0 shadow-card transition-[opacity,scale,display] duration-150 ease-out transition-discrete group-open:block group-open:scale-100 group-open:opacity-100 starting:group-open:scale-95 starting:group-open:opacity-0">
          <a href="/api/export?format=json" download className={MENU_ITEM}>
            Export JSON <span>lossless</span>
          </a>
          <a href="/api/export?format=csv" download className={MENU_ITEM}>
            Export CSV <span>+ minutes</span>
          </a>
          <hr className="mx-0.5 my-1 border-line-soft" />
          <Link to="/stats" className={MENU_ITEM}>
            Open stats <span>↗</span>
          </Link>
        </div>
      </details>
    </div>
  );
}
