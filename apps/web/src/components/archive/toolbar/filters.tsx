import {
  LuArrowDownWideNarrow,
  LuBookmark,
  LuCheck,
  LuChevronDown,
  LuEllipsisVertical,
  LuFileJson,
  LuFileSpreadsheet,
  LuFilm,
  LuFilterX,
  LuLayoutGrid,
  LuList,
  LuShapes,
  LuSlidersHorizontal,
  LuTag,
  LuTv,
  LuUpload,
} from "react-icons/lu";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { ITEM_TYPES, SORTS, type Sort } from "@reelm/shared";

import { api } from "@/lib/api";
import {
  type Filters as FilterState,
  type View,
  writeView,
} from "@/components/archive/toolbar/query";

const SORT_LABELS: Record<Sort, string> = {
  added: "Recently added",
  score: "Highest rated",
  year: "Newest release",
  title: "A-Z",
};

const MENU_LABEL = "px-2 pt-1 pb-1 text-[10px] tracking-[0.09em] text-ink-3 uppercase";

const MENU_ITEM =
  "flex items-center gap-2 rounded-[6px] px-2 py-2 text-[13px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink disabled:pointer-events-none disabled:opacity-50 [&>span]:ml-auto [&>span]:font-mono [&>span]:text-[10.5px] [&>span]:text-ink-3";

const PANEL =
  "absolute top-[calc(100%+6px)] z-30 hidden scale-95 rounded-md border border-line bg-surface shadow-card inset-ring-1 inset-ring-ink/5 opacity-0 transition-[opacity,scale,display] duration-150 ease-out transition-discrete group-open:block group-open:scale-100 group-open:opacity-100 starting:group-open:scale-95 starting:group-open:opacity-0";

const ON = "border-accent/35 bg-accent-wash text-accent-text";
const OFF = "border-line-soft text-ink-2 hover:border-line hover:bg-raised/40 hover:text-ink";

type FilterOption<T extends string> = {
  value: T;
  label: ReactNode;
  title?: string;
};

type SelectProps = {
  label: string;
  icon: ReactNode;
  value: string;
  onChange: (value: string) => void;
  on: boolean;
  children: ReactNode;
};

type SegProps<T extends string> = {
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (value: T) => void;
  accent?: boolean;
  fill?: boolean | "mobile";
};

type ControlsProps = {
  value: FilterState;
  onChange: (patch: Partial<FilterState>) => void;
  genres: string[];
  tags: string[];
  labelled?: boolean;
};

type FiltersProps = ControlsProps & {
  onClear: () => void;
  onImported: () => void;
  total: number;
  view: View;
  onView: (view: View) => void;
};

type ImportReport = { ok: boolean; text: string };

function useDismissibleDetails() {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: Event) => {
      const menu = ref.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !ref.current?.open) return;
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return ref;
}

const Rule = ({ className = "" }: { className?: string }) => (
  <span
    aria-hidden="true"
    className={`hidden h-5 w-px flex-none bg-line-soft lg:block ${className}`}
  />
);

function Select({ label, icon, value, onChange, on, children }: SelectProps) {
  return (
    <div className="group relative w-full lg:w-38">
      <span
        className={`pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 ${on ? "text-accent-text" : "text-ink-3"}`}
      >
        {icon}
      </span>

      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-9 w-full cursor-pointer appearance-none truncate rounded-sm border bg-surface pr-7 pl-7.5 text-[13px] font-medium tracking-[-0.01em] outline-none transition-colors duration-150 ease-out focus-visible:border-ink-3 lg:h-8 [&>option]:bg-surface [&>option]:font-normal [&>option]:text-ink ${on ? ON : OFF}`}
      >
        {children}
      </select>

      <LuChevronDown
        size={12}
        strokeWidth={2.4}
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 transition-colors duration-150 ease-out ${on ? "text-accent-text/70" : "text-ink-3 group-hover:text-ink-2"}`}
      />
    </div>
  );
}

function Seg<T extends string>({ label, value, options, onChange, accent, fill }: SegProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const active = groupRef.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!active) return setPill(null);

    const measure = () => setPill({ left: active.offsetLeft, width: active.offsetWidth });
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(active);
    return () => observer.disconnect();
  }, [value, options.length]);

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={label}
      className={`relative flex items-stretch rounded-sm border border-line-soft bg-surface p-0.5 lg:h-8 ${
        fill === "mobile"
          ? "h-10 w-full lg:h-8 lg:w-auto lg:flex-none"
          : fill
            ? "h-10 w-full"
            : "h-9 flex-none"
      }`}
    >
      <span
        aria-hidden="true"
        style={pill ? { transform: `translateX(${pill.left}px)`, width: pill.width } : undefined}
        className={`pointer-events-none absolute inset-y-0.5 left-0 rounded-[6px] bg-raised shadow-[0_1px_2px_rgba(0,0,0,0.22)] inset-ring-1 inset-ring-ink/6 transition-[transform,width] duration-200 ease-out motion-reduce:transition-none ${
          pill ? "" : "opacity-0"
        }`}
      />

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
              fill === "mobile" ? "flex-1 lg:flex-none" : fill ? "flex-1" : "",
              "relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium tracking-[-0.01em] whitespace-nowrap outline-none transition-[color,transform] duration-150 ease-out focus-visible:inset-ring-2 focus-visible:inset-ring-line active:scale-[0.97] motion-reduce:transition-none",
              on ? (accent ? "text-accent-text" : "text-ink") : "text-ink-3 hover:text-ink-2",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function Controls({ value, onChange, genres, tags, labelled }: ControlsProps) {
  const fields: { label: string; node: ReactNode }[] = [
    {
      label: "Format",
      node: (
        <Seg
          fill={labelled}
          label="Format"
          value={value.type}
          onChange={(type) => onChange({ type })}
          options={[
            { value: "" as const, label: "All" },
            ...ITEM_TYPES.map((type) => ({
              value: type,
              label: (
                <>
                  {type === "film" ? (
                    <LuFilm size={13} strokeWidth={2.2} />
                  ) : (
                    <LuTv size={13} strokeWidth={2.2} />
                  )}
                  {type === "film" ? "Films" : "Shows"}
                </>
              ),
            })),
          ]}
        />
      ),
    },

    ...(genres.length > 0
      ? [
          {
            label: "Genre",
            node: (
              <Select
                label="Genre"
                icon={<LuShapes size={13} />}
                value={value.genre}
                onChange={(genre) => onChange({ genre })}
                on={Boolean(value.genre)}
              >
                <option value="">All genres</option>
                {genres.map((genre) => (
                  <option key={genre} value={genre}>
                    {genre}
                  </option>
                ))}
              </Select>
            ),
          },
        ]
      : []),

    ...(tags.length > 0
      ? [
          {
            label: "Tag",
            node: (
              <Select
                label="Tag"
                icon={<LuTag size={13} />}
                value={value.tag}
                onChange={(tag) => onChange({ tag })}
                on={Boolean(value.tag)}
              >
                <option value="">All tags</option>
                {tags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </Select>
            ),
          },
        ]
      : []),

    {
      label: "Sort",
      node: (
        <Select
          label="Sort"
          icon={<LuArrowDownWideNarrow size={13} />}
          value={value.sort}
          onChange={(sort) => onChange({ sort: sort as Sort })}
          on={value.sort !== "added"}
        >
          {SORTS.map((sort) => (
            <option key={sort} value={sort}>
              {SORT_LABELS[sort]}
            </option>
          ))}
        </Select>
      ),
    },
  ];

  return (
    <>
      {fields.map((field) =>
        labelled ? (
          <div key={field.label} className="flex flex-col gap-1">
            <span className="px-0.5 text-[10px] leading-none tracking-[0.09em] text-ink-3 uppercase">
              {field.label}
            </span>
            {field.node}
          </div>
        ) : (
          <Fragment key={field.label}>{field.node}</Fragment>
        ),
      )}
    </>
  );
}

export default function Filters({
  value,
  onChange,
  onClear,
  onImported,
  total,
  view,
  onView,
  genres,
  tags,
}: FiltersProps) {
  const sheet = useDismissibleDetails();
  const menu = useDismissibleDetails();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);

  const runImport = async (file: File) => {
    setBusy(true);
    setReport(null);
    try {
      const format = file.name.toLowerCase().endsWith(".csv") ? "csv" : "json";
      const { created, updated, skipped } = await api.data.import(await file.text(), format);
      setReport({
        ok: true,
        text: `${created} added, ${updated} updated${skipped.length ? `, ${skipped.length} skipped` : ""}.`,
      });
      if (created || updated) onImported();
    } catch (cause) {
      setReport({ ok: false, text: cause instanceof Error ? cause.message : "Import failed." });
    } finally {
      setBusy(false);
    }
  };

  const chooseView = (next: View) => {
    onView(next);
    writeView(next);
  };

  const active = [value.status, value.type, value.liked, value.genre, value.tag].filter(
    Boolean,
  ).length;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Seg
        accent
        fill="mobile"
        label="Watch status"
        value={value.status}
        onChange={(status) => onChange({ status })}
        options={[
          { value: "" as const, label: "All" },
          {
            value: "watched" as const,
            label: (
              <>
                <LuCheck size={13} strokeWidth={2.2} />
                Watched
              </>
            ),
          },
          {
            value: "watchlist" as const,
            label: (
              <>
                <LuBookmark size={13} strokeWidth={2.2} />
                Watchlist
              </>
            ),
          },
        ]}
      />

      <Rule />

      <div className="hidden lg:contents">
        <Controls value={value} onChange={onChange} genres={genres} tags={tags} />
      </div>

      <div className="flex w-full items-center gap-2 lg:contents">
        <details ref={sheet} className="group relative flex-none lg:hidden">
          <summary
            className={`flex h-9 cursor-pointer list-none items-center gap-1.5 rounded-sm border bg-surface pr-2 pl-2.5 text-[13px] font-medium tracking-[-0.01em] transition-colors duration-150 ease-out [&::-webkit-details-marker]:hidden ${
              active > 0 ? ON : OFF
            }`}
          >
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
          </summary>

          <div
            className={`${PANEL} left-0 w-[min(19rem,calc(100vw-2rem))] origin-top-left overflow-hidden`}
          >
            <div className="flex flex-col gap-3.5 p-3">
              <Controls labelled value={value} onChange={onChange} genres={genres} tags={tags} />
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
          </div>
        </details>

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
          <Seg
            label="View"
            value={view}
            onChange={chooseView}
            options={[
              {
                value: "expanded" as const,
                label: <LuLayoutGrid size={14} strokeWidth={2.2} />,
                title: "Poster view",
              },
              {
                value: "compact" as const,
                label: <LuList size={14} strokeWidth={2.2} />,
                title: "Compact view",
              },
            ]}
          />

          <details ref={menu} className="group relative flex-none">
            <summary
              aria-label="Import and export"
              className="grid size-9 cursor-pointer list-none place-items-center rounded-sm border border-line-soft bg-surface text-ink-2 transition-[color,border-color,background-color,transform] duration-150 ease-out group-open:border-line group-open:bg-raised group-open:text-ink hover:border-line hover:bg-raised/40 hover:text-ink active:scale-[0.96] lg:size-8 [&::-webkit-details-marker]:hidden"
            >
              <LuEllipsisVertical size={15} strokeWidth={2.2} aria-hidden="true" />
            </summary>

            <div className={`${PANEL} right-0 w-56 origin-top-right p-1.5`}>
              <p className={MENU_LABEL}>Export</p>
              <a href={api.data.exportUrl("json")} download className={MENU_ITEM}>
                <LuFileJson size={14} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                JSON <span>lossless</span>
              </a>
              <a href={api.data.exportUrl("csv")} download className={MENU_ITEM}>
                <LuFileSpreadsheet
                  size={14}
                  strokeWidth={2}
                  aria-hidden="true"
                  className="text-ink-3"
                />
                CSV <span>+ minutes</span>
              </a>

              <hr className="mx-1 my-1.5 border-line-soft" />

              <p className={MENU_LABEL}>Import</p>
              <button
                type="button"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
                className={`w-full ${MENU_ITEM}`}
              >
                <LuUpload size={14} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                {busy ? "Importing…" : "Choose a file"}
                <span>json · csv</span>
              </button>

              <input
                ref={fileRef}
                type="file"
                accept=".json,.csv,application/json,text/csv"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) runImport(file);
                }}
              />

              {report && (
                <p
                  role="status"
                  className={`mx-1 mt-1.5 rounded-[6px] px-2 py-1.5 text-[11px] leading-relaxed ${
                    report.ok ? "bg-raised text-ink-2" : "bg-danger/10 text-danger"
                  }`}
                >
                  {report.text}
                </p>
              )}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
