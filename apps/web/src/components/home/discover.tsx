import { useState } from "react";
import type { FriendRecc, ReccRow, SearchResult } from "@reelm/shared";

import Search from "@/components/archive/toolbar/search";
import ReccRail, { ReccRailSkeleton } from "@/components/home/recc-rail";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/** Suggested moods under the field. Anything else can be typed. */
const MOODS = ["Crime thriller", "Anime", "Feel-good", "Sci-fi", "Horror", "Comedy"];

type Shelf = {
  id: string;
  label: string;
  caption: string;
  titles: SearchResult[];
  note?: (title: SearchResult) => string;
};

const PICK =
  "inline-flex h-8 flex-none cursor-pointer items-center rounded-sm border px-3 text-[12.5px] whitespace-nowrap outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-accent/50 motion-reduce:transition-none";

/**
 * Find something new: search by mood or a title you liked. With no query, shows one shelf
 * at a time behind a row of picks.
 */
export default function Discover({
  reccs,
  reccsLoading,
  friends,
}: {
  reccs: ReccRow[] | null;
  reccsLoading: boolean;
  friends: FriendRecc[] | null;
}) {
  const [q, setQ] = useState("");
  // Remounts the field when a mood is picked, so it shows the words.
  const [picked, setPicked] = useState(0);
  const [shelfId, setShelfId] = useState<string | null>(null);

  const search = useApi(
    (signal) => (q.length >= 2 ? api.reccsFor.search(q, signal) : Promise.resolve(null)),
    [q],
  );

  const shelves: Shelf[] = [
    ...(reccs ?? []).map((row) => ({
      id: `seed-${row.seed?.id ?? "popular"}`,
      label: row.seed?.title ?? "Popular",
      caption: row.seed ? `Because you liked ${row.seed.title}` : "Popular this week",
      titles: row.titles,
    })),
    ...(friends?.length
      ? [
          {
            id: "friends",
            label: "Friends loved",
            caption: "What your friends scored highest, that you haven't seen",
            titles: friends,
            note: (title: SearchResult) => {
              const n = friends.find((r) => r.tmdbKey === title.tmdbKey)?.lovedBy ?? 0;
              return n === 1 ? "1 friend" : `${n} friends`;
            },
          },
        ]
      : []),
  ];
  const shelf = shelves.find((s) => s.id === shelfId) ?? shelves[0];

  const pickMood = (mood: string) => {
    setQ(mood);
    setPicked((n) => n + 1);
  };

  const searching = q.length >= 2;
  const data = search.data;
  const heading =
    data?.mode === "mood"
      ? data.matched.join(" + ")
      : data?.seed
        ? `Like ${data.seed.title}${data.seed.year ? ` (${data.seed.year})` : ""}`
        : null;

  return (
    <div>
      <Search
        key={picked}
        initial={q}
        delay={450}
        onChange={setQ}
        placeholder="A mood, or a title you liked…"
      />

      <p className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1.5 text-[12.5px] text-ink-3">
        <span className="mr-1">Try</span>
        {MOODS.map((mood, i) => (
          <span key={mood} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => pickMood(mood)}
              className="cursor-pointer rounded-[4px] px-0.5 text-ink-2 underline decoration-line underline-offset-4 outline-none transition-colors duration-150 ease-out hover:text-ink hover:decoration-ink-3 focus-visible:ring-2 focus-visible:ring-accent/50"
            >
              {mood.toLowerCase()}
            </button>
            {i < MOODS.length - 1 && <span aria-hidden="true">·</span>}
          </span>
        ))}
      </p>

      <div className="mt-7 max-sm:mt-6">
        {searching ? (
          <>
            <div className="mb-3 flex min-h-5 items-baseline justify-between gap-3">
              <p className="truncate text-[13px] text-ink-2">
                {search.loading ? "Looking…" : heading}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQ("");
                  setPicked((n) => n + 1);
                }}
                className="flex-none cursor-pointer font-mono text-[11px] text-ink-3 underline decoration-line underline-offset-4 hover:text-ink"
              >
                Back to your picks
              </button>
            </div>
            {search.loading ? (
              <ReccRailSkeleton />
            ) : search.error ? (
              <p className="text-[13px] text-danger">{search.error}</p>
            ) : data && data.titles.length > 0 ? (
              <ReccRail titles={data.titles} />
            ) : (
              <p className="py-6 text-[13px] text-ink-3">
                {data?.mode === "like" && !data.seed
                  ? `No title called "${q}". Try a mood instead, like "crime thriller".`
                  : "Nothing new for that. You may have seen it all already."}
              </p>
            )}
          </>
        ) : reccsLoading ? (
          <>
            <div className="mb-4 flex gap-2">
              {[96, 132, 88].map((w) => (
                <span key={w} className="h-8 rounded-sm bg-raised/60" style={{ width: w }} />
              ))}
            </div>
            <ReccRailSkeleton />
          </>
        ) : shelf ? (
          <>
            {shelves.length > 1 && (
              <div
                role="tablist"
                aria-label="Suggestions"
                className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
              >
                {shelves.map((s) => {
                  const on = s.id === shelf.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => setShelfId(s.id)}
                      className={`${PICK} ${
                        on
                          ? "border-accent/35 bg-accent/12 text-accent-text"
                          : "border-line-soft bg-raised/40 text-ink-2 hover:border-line hover:text-ink"
                      }`}
                    >
                      <span className="max-w-48 truncate">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="mb-3 text-[13px] text-ink-3">{shelf.caption}</p>
            {/* Keyed so a new shelf rises in. */}
            <div key={shelf.id}>
              <ReccRail titles={shelf.titles} note={shelf.note} />
            </div>
          </>
        ) : (
          <p className="py-6 text-[13px] text-ink-3">
            Score a few titles 8 or more and picks based on them will show up here.
          </p>
        )}
      </div>
    </div>
  );
}
