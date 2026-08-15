import { Fragment, type ReactNode } from "react";
import { LuArrowDownWideNarrow, LuFilm, LuShapes, LuTag, LuTv } from "react-icons/lu";

import { ITEM_TYPES, SORTS, type Sort } from "@reelm/shared";

import type { Filters } from "@/components/archive/toolbar/query";
import Select from "@/components/ui/select";
import Tabs from "@/components/ui/tabs";

const SORT_LABELS: Record<Sort, string> = {
  added: "Recently added",
  score: "Highest rated",
  year: "Newest release",
  title: "A-Z",
};

export type FilterFieldsProps = {
  value: Filters;
  onChange: (patch: Partial<Filters>) => void;
  genres: string[];
  tags: string[];
  /** The sheet stacks them under captions; the bar runs them bare, in a line. */
  labelled?: boolean;
};

/**
 * What you narrow the archive by, minus the status strip — that one leads the bar on its
 * own, because it is the question people actually arrive with.
 *
 * Genre and tag only appear once the archive has any: a select whose whole list is "All
 * genres" is a control that cannot do anything.
 */
export default function FilterFields({
  value,
  onChange,
  genres,
  tags,
  labelled,
}: FilterFieldsProps) {
  const fields: { label: string; node: ReactNode }[] = [
    {
      label: "Format",
      node: (
        <Tabs
          fill={labelled}
          label="Format"
          value={value.type}
          onChange={(type) => onChange({ type })}
          options={[
            { value: "" as const, label: "All" },
            ...ITEM_TYPES.map((type) => ({
              value: type,
              label: type === "film" ? "Films" : "Shows",
              icon:
                type === "film" ? (
                  <LuFilm size={13} strokeWidth={2.2} />
                ) : (
                  <LuTv size={13} strokeWidth={2.2} />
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
