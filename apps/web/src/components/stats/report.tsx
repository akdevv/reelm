import type { Stats as StatsPayload, Status } from "@reelm/shared";
import type { ReactNode } from "react";
import { LuCalendar, LuChartColumn, LuClock, LuHourglass, LuStar, LuTrophy } from "react-icons/lu";

import Bars from "@/components/stats/bars";
import Block from "@/components/stats/block";
import { fmt, hrs, n } from "@/components/stats/format";
import Hero, { Figure } from "@/components/stats/hero";
import Rail, { Cell } from "@/components/stats/rail";
import SplitBar from "@/components/stats/split-bar";
import Rank from "@/components/stats/rank";
import Spread from "@/components/stats/spread";
import { titlePath } from "@/lib/paths";
import { plural } from "@/lib/plural";

type Scope = Status | "all";

/** One 10/10 title is a fluke, not a favourite genre — the server holds the same floor. */
const FLOOR = 3;
const TOP = 8;

export default function Report({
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
      sub: `${plural(counts.films, "film", "films", n(counts.films))} · ${plural(counts.shows, "show", "shows", n(counts.shows))}`,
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
        aside={<SplitBar films={minutes.films} shows={minutes.shows} />}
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
              value: plural(decade.count, "title", "titles", n(decade.count)),
              fraction: decade.count / (peakDecade?.count || 1),
            }))}
          />
        </Block>
      </div>
    </>
  );
}
