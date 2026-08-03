import type { Stats as StatsPayload, Status } from "@reelm/shared";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import {
  LuBookmark,
  LuCalendar,
  LuChartColumn,
  LuCheck,
  LuClock,
  LuHourglass,
  LuLayers,
  LuPlay,
  LuRotateCw,
  LuStar,
  LuTriangleAlert,
  LuTrophy,
} from "react-icons/lu";

import { titlePath } from "@/components/archive/item-path";
import { Bone } from "@/components/film/skeletons";
import StateShell, { Badge } from "@/components/common/state-shell";
import {
  Bars,
  Block,
  Cell,
  Figure,
  Hero,
  Rail,
  Rank,
  Spread,
  Split,
  fmt,
  hrs,
  n,
} from "@/components/stats";
import { Button } from "@/components/ui/button";
import Tabs, { type Tab } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

type Scope = Status | "all";

/**
 * "Watched" is the honest default: hours you only intend to spend are not hours spent.
 *
 * The glyphs are the archive's, not new ones — a tick is "watched" everywhere in the app,
 * and a scope switch that invented its own marks would make the same four states look
 * like four different things depending on which page you were standing on.
 */
const SCOPES: Tab<Scope>[] = [
  { value: "watched", label: "Watched", icon: <LuCheck size={13} strokeWidth={2.2} /> },
  { value: "watching", label: "Watching", icon: <LuPlay size={12} strokeWidth={2.2} /> },
  { value: "watchlist", label: "Watchlist", icon: <LuBookmark size={13} strokeWidth={2.2} /> },
  { value: "all", label: "All", icon: <LuLayers size={13} strokeWidth={2.2} /> },
];

/** One 10/10 title is a fluke, not a favourite genre — the server holds the same floor. */
const FLOOR = 3;
const TOP = 8;

export default function Stats() {
  const [scope, setScope] = useState<Scope>("watched");
  // Bumped to re-run the same request; setting scope to what it already is would not.
  const [attempt, setAttempt] = useState(0);
  const { data, loading, error } = useApi((signal) => api.stats(scope, signal), [scope, attempt]);

  const switcher = (
    <Tabs
      accent
      // Full width where the four would otherwise run off the line, compact once the
      // kicker's row has room to hold both.
      fill="mobile"
      label="Which titles to count"
      value={scope}
      options={SCOPES}
      onChange={setScope}
    />
  );

  return (
    <section>
      <title>The numbers | Reelm.</title>
      <meta
        name="description"
        content="Hours watched, titles finished, how the scores fall and which genres take the time."
      />

      {error ? (
        <StateShell
          art={
            <Badge icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />} />
          }
          title="Couldn't load your numbers"
          hint={error}
        >
          <Button variant="secondary" onClick={() => setAttempt((count) => count + 1)}>
            <LuRotateCw size={14} aria-hidden="true" />
            Try again
          </Button>
        </StateShell>
      ) : loading && !data ? (
        <PageSkeleton />
      ) : data && data.counts.items === 0 ? (
        <div className="mx-auto my-32 text-center">
          <p className="font-display text-[34px] leading-tight text-ink">
            Nothing {scope === "watchlist" ? "queued" : "watched"} yet.
          </p>
          <p className="mt-1.5 font-mono text-[12px] text-ink-3">
            add a title and it shows up here
          </p>
          <Button asChild className="mt-6">
            <Link to="/archive">Open your archive</Link>
          </Button>
        </div>
      ) : (
        data && <Report data={data} scope={scope} control={switcher} />
      )}
    </section>
  );
}

function Report({
  data,
  scope,
  control,
}: {
  data: StatsPayload;
  scope: Scope;
  control: ReactNode;
}) {
  const { counts, minutes, genres, decades, topRated, topByMinutes } = data;

  // A watchlist has no verdicts and no scores worth charting — it is a list of intentions.
  const seen = scope !== "watchlist";
  const perTitle = counts.items ? Math.round(minutes.total / counts.items) : 0;

  const byTime = genres.filter((genre) => genre.minutes > 0);
  const byScore = genres
    .filter((genre) => genre.averageScore !== null)
    .sort((a, b) => (b.averageScore ?? 0) - (a.averageScore ?? 0));

  const peakDecade = decades.reduce(
    (top, decade) => (decade.count > (top?.count ?? 0) ? decade : top),
    decades[0],
  );

  /**
   * The rail: the counts, and only the counts.
   *
   * It also carried "most time in" and "best rated genre", which were the first row of
   * the two genre charts a screen below, restated in orange. A summary that repeats the
   * chart it introduces is not a summary — the charts answer those two, so the rail
   * stopped answering them.
   */
  const cells: { label: string; value: string; sub?: string }[] = [
    {
      label: "titles",
      value: n(counts.items),
      sub: `${n(counts.films)} films · ${n(counts.shows)} shows`,
    },
    // No "across N shows" underneath: the cell to its left has just said how many.
    ...(counts.episodes ? [{ label: "episodes", value: n(counts.episodes) }] : []),
    ...(seen
      ? [
          {
            label: "average score",
            value: data.averageScore === null ? "—" : data.averageScore.toFixed(1),
            sub: `${n(counts.rated)} rated`,
          },
          {
            label: "liked",
            value: n(counts.liked),
            sub: `${n(counts.disliked)} didn't`,
          },
        ]
      : [
          {
            label: "longest",
            value: fmt(topByMinutes[0]?.minutes ?? 0),
            sub: "single title",
          },
        ]),
  ];

  return (
    <>
      <Hero
        kicker={seen ? "Time watched" : "Time queued"}
        minutes={minutes.total}
        lede={
          <>
            <Figure>{n(Math.round(minutes.total / 60))}</Figure> hours across{" "}
            <Figure>{n(counts.items)}</Figure> titles
            {seen ? (
              <>
                {" "}
                — an average of <Figure>{fmt(perTitle)}</Figure> each.
              </>
            ) : (
              " waiting."
            )}
          </>
        }
        aside={<Split films={minutes.films} shows={minutes.shows} />}
        control={control}
      />

      <Rail>
        {cells.map((cell) => (
          <Cell key={cell.label} {...cell} />
        ))}
      </Rail>

      {/* Two columns where there is width, one where there isn't — the blocks are
          independent findings, so they wrap rather than pair off. */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-x-11">
        {/* One mark per finding, chosen for what the block measures rather than what it
            is about: two of these are genres and would otherwise take the same glyph. */}
        <Block title="Time by genre" icon={<LuClock size={13} strokeWidth={2} />}>
          <Bars
            empty="No genres yet — they arrive with a title's details."
            rows={byTime.slice(0, TOP).map((genre) => ({
              key: genre.genre,
              label: genre.genre,
              value: fmt(genre.minutes),
              fraction: genre.minutes / (byTime[0]?.minutes || 1),
            }))}
          />
        </Block>

        {seen && (
          <Block
            title="Genres by average score"
            icon={<LuStar size={13} strokeWidth={2} />}
            note={`${FLOOR}+ rated only`}
          >
            <Bars
              empty="Rate a few more titles and this fills in."
              rows={byScore.slice(0, TOP).map((genre) => ({
                key: genre.genre,
                label: genre.genre,
                value: (genre.averageScore ?? 0).toFixed(1),
                fraction: (genre.averageScore ?? 0) / 10,
              }))}
            />
          </Block>
        )}

        {/* No "N rated" caption: the rail says it, and a count of the chart's own rows is
            the furniture a note is supposed to outrank. */}
        {seen && (
          <Block title="Score spread" icon={<LuChartColumn size={13} strokeWidth={2} />}>
            <Spread counts={data.scoreSpread} />
          </Block>
        )}

        {/* The payload does not say which kind a title is, and it does not need to:
            the film route redirects to the show one when the server disagrees. */}
        {seen && (
          <Block title="Highest rated" icon={<LuTrophy size={13} strokeWidth={2} />}>
            <Rank
              empty="Nothing scored yet."
              href={(row) => titlePath("film", row.id)}
              rows={topRated.map((title) => ({
                id: title.id,
                title: title.title,
                year: title.year,
                value: title.score,
              }))}
            />
          </Block>
        )}

        {seen && (
          <Block title="Biggest time sinks" icon={<LuHourglass size={13} strokeWidth={2} />}>
            <Rank
              empty="Nothing logged yet."
              href={(row) => titlePath("film", row.id)}
              rows={topByMinutes.map((title) => ({
                id: title.id,
                title: title.title,
                value: hrs(title.minutes),
              }))}
            />
          </Block>
        )}

        <Block title="By decade" icon={<LuCalendar size={13} strokeWidth={2} />}>
          <Bars
            empty="No years on your titles yet."
            rows={decades.map((decade) => ({
              key: String(decade.decade),
              label: `${decade.decade}s`,
              value: `${n(decade.count)} titles`,
              fraction: decade.count / (peakDecade?.count || 1),
            }))}
          />
        </Block>
      </div>
    </>
  );
}

/** The shape the numbers land in, at a glance's worth of detail. */
function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your numbers">
      <div className="grid items-end gap-x-10 gap-y-8 py-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <Bone className="h-2.5 w-24" />
          <Bone className="mt-5 h-24 w-72 max-w-full" />
          <Bone className="mt-5 h-3 w-64 max-w-full" />
        </div>
        <div>
          <Bone className="h-2 w-full rounded-full" />
          <Bone className="mt-4 h-3 w-48" />
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] border-y border-line-soft max-sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="border-l border-line-soft px-5 py-4.5 first:border-l-0 first:pl-0"
          >
            <Bone className="h-2.5 w-16" />
            <Bone className="mt-3 h-6 w-14" />
            <Bone className="mt-3 h-2.5 w-20" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-x-11">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="border-b border-line-soft pt-6.5 pb-7">
            <Bone className="h-3 w-32" />
            <Bone className="mt-5 h-24 w-full rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
