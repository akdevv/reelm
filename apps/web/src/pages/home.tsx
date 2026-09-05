import { Link } from "react-router";
import { LuBookmark, LuChartColumn, LuCheck, LuPlay, LuPlus, LuUsers } from "react-icons/lu";

import Greeting from "@/components/home/greeting";
import PosterRail from "@/components/home/poster-rail";
import ResumeCards from "@/components/home/resume-card";
import FriendsRail from "@/components/home/friends-rail";
import Spotlight from "@/components/home/spotlight";
import TotalsRail from "@/components/home/totals-rail";
import { Button } from "@/components/ui/button";
import Section, { SECTION_LINK } from "@/components/ui/section";
import { FRIENDS_PATH } from "@/lib/paths";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const RAIL = 12;

const hours = (minutes: number) => Math.round(minutes / 60);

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

  // Rows that are already open to you — the friendship was the permission, so this is a
  // read, not a second privacy question.
  const { data: feed, loading: feedLoading } = useApi(
    (signal) => api.friends.feed(RAIL, signal),
    [],
  );

  const inProgress = watching?.items ?? [];
  const onDeck = queued?.items ?? [];
  const finished = recent?.items ?? [];

  const loading = statsLoading || watchingLoading || queuedLoading || recentLoading;
  const bare = !loading && (stats?.counts.items ?? 0) === 0 && onDeck.length === 0;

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
          <Greeting standing={standing} />
        )}
      </header>

      {!bare && (
        <div className="mt-9 flex flex-col gap-10 max-sm:mt-8 max-sm:gap-8">
          {/* What you are in the middle of comes first — it is the only shelf here with a
              next step already attached to it. */}
          {(watchingLoading || inProgress.length > 0) && (
            <Section
              title="Carry on"
              icon={<LuPlay size={14} strokeWidth={2} />}
              aside={
                <Link to="/archive?status=watching" className={SECTION_LINK}>
                  All watching
                </Link>
              }
            >
              <ResumeCards items={inProgress} loading={watchingLoading} />
            </Section>
          )}

          {onDeck.length > 0 && (
            <Section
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
            </Section>
          )}

          {(recentLoading || finished.length > 0) && (
            <Section
              title="Recently finished"
              icon={<LuCheck size={14} strokeWidth={2} />}
              aside={
                <Link to="/archive?status=watched" className={SECTION_LINK}>
                  All watched
                </Link>
              }
            >
              <PosterRail items={finished} loading={recentLoading} />
            </Section>
          )}

          {/* Below your own shelves: what you are watching is the reason you opened the
              page, and what somebody else archived is the reason you stay on it. */}
          {(feed?.length ?? 0) > 0 && (
            <Section
              title="From your friends"
              icon={<LuUsers size={14} strokeWidth={2} />}
              aside={
                <Link to={FRIENDS_PATH} className={SECTION_LINK}>
                  Everyone
                </Link>
              }
            >
              <FriendsRail feed={feed ?? []} loading={feedLoading} />
            </Section>
          )}

          {(statsLoading || stats) && (
            <Section
              title="What it adds up to"
              icon={<LuChartColumn size={14} strokeWidth={2} />}
              aside={
                <Link to="/stats" className={SECTION_LINK}>
                  The numbers
                </Link>
              }
            >
              <TotalsRail
                totals={
                  stats && {
                    items: stats.counts.items,
                    films: stats.counts.films,
                    shows: stats.counts.shows,
                    episodes: stats.counts.episodes,
                    minutes: stats.minutes.total,
                  }
                }
                loading={statsLoading}
              />
            </Section>
          )}
        </div>
      )}
    </section>
  );
}
