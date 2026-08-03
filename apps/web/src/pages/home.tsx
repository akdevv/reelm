import { Link } from "react-router";
import { LuBookmark, LuChartColumn, LuCheck, LuPlay, LuPlus } from "react-icons/lu";

import FilmSection from "@/components/film/film-section";
import { Bone } from "@/components/film/skeletons";
import PosterRail from "@/components/home/poster-rail";
import ResumeCards from "@/components/home/resume-card";
import Spotlight from "@/components/home/spotlight";
import { Cell, Rail, fmt } from "@/components/stats";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const RAIL = 12;

/**
 * What a shelf hangs off its heading. These go somewhere — they are links to a filtered
 * archive, not controls — so they are set as links: a word and a rule under it. The
 * outlined chip they replaced is the right object for "Edit" or "Mark all", which do
 * something to the page you are on, and the wrong one for leaving it.
 */
const SECTION_LINK =
  "font-mono text-[11px] whitespace-nowrap text-ink-3 underline decoration-line decoration-1 underline-offset-4 outline-none transition-[color,text-decoration-color] duration-150 ease-out hover:text-ink hover:decoration-ink-3 focus-visible:text-ink focus-visible:decoration-accent";

const hours = (minutes: number) => Math.round(minutes / 60);

/** Whoever is reading this already knows what time it is; the page may as well agree. */
const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
};

/**
 * The front page of something you own is not a brochure — you already use this. So it
 * answers the questions you actually arrive with, in the order you have them: what am I
 * part-way through, what should I put on, and what have I just finished.
 *
 * The marketing line is kept for exactly one case: an archive with nothing in it, which
 * has nothing else to say.
 */
export default function Home() {
  const { data: stats, loading: statsLoading } = useApi(
    (signal) => api.stats("watched", signal),
    [],
  );

  const { data: watching, loading: watchingLoading } = useApi(
    (signal) => api.items.list({ status: "watching", limit: RAIL, sort: "added" }, signal),
    [],
  );

  const { data: queued, loading: queuedLoading } = useApi(
    (signal) => api.items.list({ status: "watchlist", limit: 40, sort: "added" }, signal),
    [],
  );

  const { data: recent, loading: recentLoading } = useApi(
    (signal) => api.items.list({ status: "watched", limit: RAIL, sort: "added" }, signal),
    [],
  );

  const inProgress = watching?.items ?? [];
  const onDeck = queued?.items ?? [];
  const finished = recent?.items ?? [];

  const loading = statsLoading || watchingLoading || queuedLoading || recentLoading;
  const bare = !loading && (stats?.counts.items ?? 0) === 0 && onDeck.length === 0;

  // What the greeting is actually about, in the order it matters. Numerals carry ink
  // and the words stay grey — a line of uniform mono grey read as a caption nobody set.
  const standing = [
    inProgress.length ? { value: inProgress.length, label: "on the go" } : null,
    queued?.total ? { value: queued.total, label: "waiting" } : null,
    stats?.minutes.total
      ? { value: hours(stats.minutes.total).toLocaleString(), label: "hours logged" }
      : null,
  ].filter((entry) => entry !== null);

  return (
    <section className="mx-auto max-w-6xl">
      <title>Reelm.</title>
      <meta
        name="description"
        content="A private ledger of films and shows — what you finished, what you thought of it, and what the hours add up to."
      />

      <header>
        {bare ? (
          <>
            <p className="font-mono text-[11px] tracking-[0.09em] text-ink-3 uppercase">Reelm</p>
            <h1 className="mt-3 max-w-[18ch] font-display text-6xl leading-[0.95] text-ink max-sm:text-[38px]">
              Everything you watched<span className="text-accent-text">.</span>
            </h1>
            <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-ink-2 max-sm:text-[14px]">
              A private ledger of films and shows — what you finished, what you thought of it, and
              what the hours add up to.
            </p>

            <Button asChild className="mt-7">
              <Link to="/archive">
                <LuPlus size={14} aria-hidden="true" />
                Start your archive
              </Link>
            </Button>
          </>
        ) : (
          <>
            {/* Six words about you beats a slogan you have already read four hundred times. */}
            <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
              {greeting()}
              <span className="text-accent-text">.</span>
            </h1>

            <p className="mt-4 flex min-h-5 flex-wrap items-baseline gap-x-2.5 gap-y-1 font-mono text-[12px] text-ink-3">
              {standing.map((entry, index) => (
                <span key={entry.label} className="flex items-baseline gap-2.5">
                  {index > 0 && (
                    <span aria-hidden="true" className="text-ink-3/35">
                      ·
                    </span>
                  )}
                  <span className="tabular-nums text-ink">{entry.value}</span>
                  {entry.label}
                </span>
              ))}
            </p>
          </>
        )}
      </header>

      {!bare && (
        <div className="mt-9 flex flex-col gap-10 max-sm:mt-8 max-sm:gap-8">
          {/* What you are in the middle of comes first — it is the only shelf here with
              a next step already attached to it. */}
          {(watchingLoading || inProgress.length > 0) && (
            <FilmSection
              title="Carry on"
              icon={<LuPlay size={14} strokeWidth={2} />}
              aside={
                <Link to="/archive?status=watching" className={SECTION_LINK}>
                  All watching
                </Link>
              }
            >
              <ResumeCards items={inProgress} loading={watchingLoading} />
            </FilmSection>
          )}

          {onDeck.length > 0 && (
            <FilmSection
              title="Up next"
              icon={<LuBookmark size={14} strokeWidth={2} />}
              aside={
                <Link to="/archive?status=watchlist" className={SECTION_LINK}>
                  All {queued?.total ?? onDeck.length}
                </Link>
              }
            >
              <div className="flex flex-col gap-5">
                <Spotlight items={onDeck} />
                <PosterRail items={onDeck.slice(0, RAIL)} loading={queuedLoading} />
              </div>
            </FilmSection>
          )}

          {(recentLoading || finished.length > 0) && (
            <FilmSection
              title="Recently finished"
              icon={<LuCheck size={14} strokeWidth={2} />}
              aside={
                <Link to="/archive?status=watched" className={SECTION_LINK}>
                  All watched
                </Link>
              }
            >
              <PosterRail items={finished} loading={recentLoading} />
            </FilmSection>
          )}

          {/* The tally, last: it is the reason the archive exists, not the reason you
              opened it. Set as the stats page's own rail rather than a second, plainer
              version of it — ruled top and bottom, hairlines between, numerals in the
              serif every statistic in this app is set in. A statistic is a reading, and
              the two pages should not disagree about what one looks like. */}
          {(statsLoading || stats) && (
            <FilmSection
              title="What it adds up to"
              icon={<LuChartColumn size={14} strokeWidth={2} />}
              aside={
                <Link to="/stats" className={SECTION_LINK}>
                  The numbers
                </Link>
              }
            >
              {statsLoading && !stats ? (
                <div className="grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] border-y border-line-soft max-sm:grid-cols-2">
                  {Array.from({ length: 3 }, (_, index) => (
                    <div
                      key={index}
                      className="border-l border-line-soft px-5 py-4.5 first:border-l-0 first:pl-0"
                    >
                      <Bone className="h-2.5 w-14" />
                      <Bone className="mt-3 h-6 w-16" />
                      <Bone className="mt-3 h-2.5 w-20" />
                    </div>
                  ))}
                </div>
              ) : (
                stats && (
                  <Rail>
                    <Cell
                      label="hours"
                      value={hours(stats.minutes.total).toLocaleString()}
                      sub={fmt(stats.minutes.total)}
                    />
                    <Cell
                      label="titles"
                      value={stats.counts.items.toLocaleString()}
                      sub={`${stats.counts.films} films · ${stats.counts.shows} shows`}
                    />
                    <Cell
                      label="episodes"
                      value={stats.counts.episodes.toLocaleString()}
                      sub={
                        stats.counts.shows > 0 ? `across ${stats.counts.shows} shows` : undefined
                      }
                    />
                  </Rail>
                )
              )}
            </FilmSection>
          )}
        </div>
      )}
    </section>
  );
}
