import { Link } from "react-router";
import {
  LuBookmark,
  LuChartColumn,
  LuCheck,
  LuListVideo,
  LuPlay,
  LuPlus,
  LuUsers,
} from "react-icons/lu";

import LiftOff from "@/components/common/illustrations/lift-off";
import Chapter from "@/components/home/chapter";
import Discover from "@/components/home/discover";
import Greeting, { type Standing } from "@/components/home/greeting";
import ListShelf from "@/components/home/list-shelf";
import PosterRail from "@/components/home/poster-rail";
import ResumeCards from "@/components/home/resume-card";
import FriendsRail from "@/components/home/friends-rail";
import Spotlight from "@/components/home/spotlight";
import TotalsRail from "@/components/home/totals-rail";
import { Button } from "@/components/ui/button";
import Section, { SECTION_LINK } from "@/components/ui/section";
import { FRIENDS_PATH, listsPath } from "@/lib/paths";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/use-session";

const RAIL = 12;
/** Max titles on the Carry on shelf. */
const CARRY_ON = 6;
/** Max recc shelves. */
const RECC_ROWS = 3;

const hours = (minutes: number) => Math.round(minutes / 60);

/**
 * Home: what you're in the middle of and what's next, then "Something new" (discovery),
 * then "Your shelves" (finished, lists, totals). Friends get a section when there are
 * any.
 */
export default function Home() {
  const { user } = useSession();
  const { data: stats, loading: statsLoading } = useApi(
    (signal) => api.stats("watched", signal),
    [],
  );

  // Not the plain grid call: this one includes episode progress.
  const { data: watching, loading: watchingLoading } = useApi(
    (signal) => api.items.watching(CARRY_ON, signal),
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

  // Separate from the loading gate below: it calls TMDB, so the page shouldn't wait on
  // it.
  const { data: reccs, loading: reccsLoading } = useApi(
    (signal) => api.reccs(RECC_ROWS, signal),
    [],
  );

  const { data: lists } = useApi((signal) => api.lists.all(undefined, signal), []);

  // From friends' own scores. Empty (and hidden) with no friends.
  const { data: friendReccs } = useApi((signal) => api.reccsFor.friends(signal), []);

  const { data: feed, loading: feedLoading } = useApi(
    (signal) => api.friends.feed(RAIL, signal),
    [],
  );

  const inProgress = watching ?? [];
  const onDeck = queued?.items ?? [];
  const finished = recent?.items ?? [];

  const loading = statsLoading || watchingLoading || queuedLoading || recentLoading;
  // Dropped titles aren't on any shelf. Check the full count only if every shelf is
  // empty.
  const emptyShelves =
    !loading &&
    stats?.counts.items === 0 &&
    watching?.length === 0 &&
    queued?.total === 0 &&
    recent?.total === 0;
  const { data: archiveEmpty } = useApi(
    async (signal) => emptyShelves && (await api.items.list({ limit: 1 }, signal)).total === 0,
    [emptyShelves],
  );
  const bare = emptyShelves && archiveEmpty === true;

  const standing: Standing[] = [
    inProgress.length ? { value: inProgress.length, label: "on the go", to: "/watching" } : null,
    queued?.total
      ? { value: queued.total, label: "waiting", to: "/archive?status=watchlist" }
      : null,
    lists?.length
      ? { value: lists.length, label: lists.length === 1 ? "list" : "lists", to: listsPath() }
      : null,
    stats?.minutes.total
      ? { value: hours(stats.minutes.total).toLocaleString(), label: "hours logged" }
      : null,
  ].filter((entry) => entry !== null);

  return (
    <section className="mx-auto max-w-6xl">
      <title>Home · Reelm</title>
      <meta
        name="description"
        content="What you're watching, what's up next, and what you finished recently."
      />

      <header>
        {bare ? (
          <>
            <div className="-ml-11 w-36 sm:-ml-14 sm:w-45">
              <LiftOff />
            </div>
            <h1 className="mt-5 max-w-[18ch] font-display text-6xl leading-[0.95] text-ink max-sm:text-[38px]">
              Everything you watched<span className="text-accent-text">.</span>
            </h1>
            <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-ink-2 max-sm:text-[14px]">
              Add the first film or show you've watched. Scores, notes and stats build up from
              there.
            </p>
            <Button asChild className="mt-7">
              <Link to="/archive">
                <LuPlus size={14} aria-hidden="true" />
                Start your archive
              </Link>
            </Button>
          </>
        ) : (
          <Greeting standing={standing} name={user?.name} />
        )}
      </header>

      {!bare && (
        <div className="mt-10 flex flex-col gap-16 max-sm:mt-8 max-sm:gap-12">
          {/* In progress and up next come first, with no chapter name. */}
          <div className="flex flex-col gap-10 max-sm:gap-8">
            {(watchingLoading || inProgress.length > 0) && (
              <Section
                title="Carry on"
                icon={<LuPlay size={14} strokeWidth={2} />}
                aside={
                  <Link to="/watching" className={SECTION_LINK}>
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
                <Spotlight items={onDeck} />
              </Section>
            )}
          </div>

          <Chapter title="Something new">
            <Discover reccs={reccs} reccsLoading={reccsLoading} friends={friendReccs} />
          </Chapter>

          <Chapter title="Your shelves">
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

            {lists && (
              <Section
                title="Lists"
                icon={<LuListVideo size={14} strokeWidth={2} />}
                aside={
                  lists.length > 0 && (
                    <Link to={listsPath()} className={SECTION_LINK}>
                      All {lists.length}
                    </Link>
                  )
                }
              >
                <ListShelf
                  lists={lists}
                  covers={finished.map((item) => ({ path: item.posterPath, title: item.title }))}
                />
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
          </Chapter>

          {(feed?.length ?? 0) > 0 && (
            <Chapter
              title="Friends"
              aside={
                <Link to={FRIENDS_PATH} className={SECTION_LINK}>
                  Everyone
                </Link>
              }
            >
              <Section title="Lately" icon={<LuUsers size={14} strokeWidth={2} />}>
                <FriendsRail feed={feed ?? []} loading={feedLoading} />
              </Section>
            </Chapter>
          )}
        </div>
      )}
    </section>
  );
}
