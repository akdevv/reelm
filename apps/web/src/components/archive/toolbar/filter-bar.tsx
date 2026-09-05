import { LuBookmark, LuCheck, LuChevronDown, LuFilterX, LuSlidersHorizontal } from "react-icons/lu";

import DataMenu from "@/components/archive/toolbar/data-menu";
import FilterFields, { type FilterFieldsProps } from "@/components/archive/toolbar/filter-fields";
import ViewSwitch from "@/components/archive/toolbar/view-switch";
import type { View } from "@/components/archive/toolbar/query";
import Popover from "@/components/ui/popover";
import Tabs from "@/components/ui/tabs";

const ON = "border-accent/35 bg-accent-wash text-accent-text";
const OFF = "border-line-soft text-ink-2 hover:border-line hover:bg-raised/40 hover:text-ink";

/** Divides the bar into groups. Only where there is a bar — a phone stacks instead. */
const Rule = ({ className = "" }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={`hidden h-5 w-px flex-none bg-line-soft lg:block ${className}`}
  />
);

/**
 * One line on a desktop, three on a phone.
 *
 * Status leads on its own strip because it is the question people arrive with; everything
 * else folds into a sheet once the row runs out of width, with a count on the trigger so a
 * narrowed archive says so while its controls are hidden.
 */
export default function FilterBar({
  value,
  onChange,
  onClear,
  onImported,
  readOnly = false,
  total,
  view,
  onView,
  genres,
  tags,
}: FilterFieldsProps & {
  onClear: () => void;
  onImported: () => void;
  /** Import and export are yours alone, so they leave the bar on a friend's archive. */
  readOnly?: boolean;
  total: number;
  view: View;
  onView: (view: View) => void;
}) {
  const active = [value.status, value.type, value.liked, value.genre, value.tag].filter(
    Boolean,
  ).length;

  const fields = <FilterFields value={value} onChange={onChange} genres={genres} tags={tags} />;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Tabs
        accent
        fill="mobile"
        label="Watch status"
        value={value.status}
        onChange={(status) => onChange({ status })}
        options={[
          { value: "" as const, label: "All" },
          {
            value: "watched" as const,
            label: "Watched",
            icon: <LuCheck size={13} strokeWidth={2.2} />,
          },
          {
            value: "watchlist" as const,
            label: "Watchlist",
            icon: <LuBookmark size={13} strokeWidth={2.2} />,
          },
        ]}
      />

      <Rule />

      <div className="hidden lg:contents">{fields}</div>

      <div className="flex w-full items-center gap-2 lg:contents">
        <div className="lg:hidden">
          <Popover
            align="left"
            className="w-[min(19rem,calc(100vw-2rem))] overflow-hidden"
            triggerClassName={`flex h-9 items-center gap-1.5 rounded-sm border bg-surface pr-2 pl-2.5 text-[13px] font-medium tracking-[-0.01em] transition-colors duration-150 ease-out ${
              active > 0 ? ON : OFF
            }`}
            trigger={
              <>
                <LuSlidersHorizontal size={13} strokeWidth={2.2} aria-hidden="true" />
                Filters
                {active > 0 && (
                  <span className="rounded-[4px] bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
                    {active}
                  </span>
                )}
                <LuChevronDown
                  size={12}
                  strokeWidth={2.4}
                  aria-hidden="true"
                  className={`ml-0.5 transition-transform duration-150 ease-out group-open:rotate-180 ${
                    active > 0 ? "text-accent-text/70" : "text-ink-3"
                  }`}
                />
              </>
            }
          >
            <div className="flex flex-col gap-3.5 p-3">
              <FilterFields
                labelled
                value={value}
                onChange={onChange}
                genres={genres}
                tags={tags}
              />
            </div>

            {active > 0 && (
              <div className="flex items-center justify-between border-t border-line-soft bg-raised/30 py-2 pr-2 pl-3">
                <span className="font-mono text-[11px] text-ink-3 tabular-nums">
                  {active} active
                </span>
                <button
                  type="button"
                  onClick={onClear}
                  className="flex cursor-pointer items-center gap-1.5 rounded-[6px] px-2 py-1 text-[13px] font-medium tracking-[-0.01em] text-accent-text transition-colors duration-150 ease-out active:bg-accent-wash"
                >
                  <LuFilterX size={13} strokeWidth={2.1} aria-hidden="true" />
                  Clear all
                </button>
              </div>
            )}
          </Popover>
        </div>

        {active > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="hidden h-9 flex-none cursor-pointer items-center gap-2 rounded-sm border border-accent/30 px-3 text-[13px] font-medium tracking-[-0.01em] text-accent-text outline-none transition-colors duration-150 ease-out hover:border-accent/55 hover:bg-accent-wash focus-visible:border-accent/55 lg:flex lg:h-8"
          >
            <LuFilterX size={13} strokeWidth={2.1} aria-hidden="true" />
            Clear
          </button>
        )}

        <Rule className="lg:ml-auto" />

        <div className="flex h-9 flex-none items-center px-1 lg:h-8">
          <span className="flex items-baseline gap-1.5">
            <span className="font-mono text-[13px] text-ink tabular-nums">{total}</span>
            <span className="text-[10px] tracking-[0.09em] text-ink-3 uppercase">
              {total === 1 ? "title" : "titles"}
            </span>
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2 lg:contents">
          <ViewSwitch value={view} onChange={onView} />
          {!readOnly && <DataMenu onImported={onImported} />}
        </div>
      </div>
    </div>
  );
}
