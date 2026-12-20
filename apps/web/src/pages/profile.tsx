import { useState } from "react";
import { Link, useParams } from "react-router";
import {
  LuChartColumn,
  LuChevronRight,
  LuClock,
  LuList,
  LuSlidersHorizontal,
  LuTriangleAlert,
} from "react-icons/lu";

import Avatar from "@/components/common/avatar";
import StateShell, { Badge } from "@/components/common/state-shell";
import FriendButton from "@/components/friends/friend-button";
import PosterRail from "@/components/home/poster-rail";
import TotalsRail from "@/components/home/totals-rail";
import { fmt } from "@/components/stats/format";
import { Button } from "@/components/ui/button";
import Section, { SECTION_LINK } from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { archivePath, listsPath, statsPath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/use-session";

/** "September 2026". */
const joined = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "long", year: "numeric" });

/**
 * A profile: name, handle, join date and archive size for everyone. Titles, scores and
 * lists need an accepted friendship.
 */
export default function Profile() {
  const { handle = "" } = useParams();
  const { user: me } = useSession();
  const [stamp, setStamp] = useState(0);

  const profile = useApi((signal) => api.users.get(handle, signal), [handle, stamp]);

  const person = profile.data;
  const mine = !!person && me?.id === person.id;
  const friends = person?.state === "friends";
  const bare = !!person && person.totals.items === 0;

  /**
   * Whose shelves to fetch, or nothing until the friendship is accepted. Your own always
   * loads.
   */
  const shelf = (mine || friends) && !bare ? handle : null;

  const shelfQuery = (signal: AbortSignal) =>
    shelf
      ? api.items.list({ user: shelf, limit: 12, sort: "added" }, signal)
      : Promise.resolve(null);

  const lately = useApi((signal) => shelfQuery(signal), [shelf, stamp]);

  if (profile.error) {
    return (
      <StateShell
        art={
          <Badge icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />} />
        }
        title="Nobody here"
        hint={`Nothing lives at @${handle}. The handle may have changed, or it was never yours to open.`}
      >
        <Button asChild variant="secondary">
          <Link to="/">Go home</Link>
        </Button>
      </StateShell>
    );
  }

  return (
    <section className="mx-auto max-w-3xl">
      <title>{person ? `${person.name ?? person.handle} · Reelm` : "Profile · Reelm"}</title>

      <header className="flex items-center gap-5 max-sm:flex-wrap max-sm:gap-x-4 max-sm:gap-y-4">
        {profile.loading || !person ? (
          <Skeleton className="size-20 flex-none rounded-full max-sm:size-16" />
        ) : (
          <Avatar
            name={person.name}
            handle={person.handle}
            src={person.avatarUrl}
            size={80}
            className="max-sm:size-16"
          />
        )}

        <div className="min-w-0 max-sm:order-last max-sm:basis-full">
          {profile.loading ? (
            <>
              <Skeleton className="h-9 w-52" />
              <Skeleton className="mt-3 h-3 w-40" />
            </>
          ) : (
            <>
              <div className="flex items-start gap-2">
                <h1 className="min-w-0 font-display text-[44px] leading-[1.05] text-balance wrap-break-word text-ink max-sm:text-[30px]">
                  {person?.name ?? handle}
                  <span className="text-accent-text">.</span>
                </h1>
                {mine && (
                  <Button asChild variant="ghost" size="icon-sm" className="max-sm:hidden sm:mt-1">
                    <Link to="/settings" aria-label="Settings" title="Settings">
                      <LuSlidersHorizontal size={17} aria-hidden="true" />
                    </Link>
                  </Button>
                )}
              </div>

              {person && (
                <p className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                  <span className="inline-flex items-center rounded-[5px] border border-line-soft bg-raised/50 px-2 py-0.5 font-mono text-[11.5px] leading-5 text-ink-2">
                    @{person.handle}
                  </span>

                  <span className="text-[12.5px] text-ink-3">
                    Joined {joined(person.createdAt)}
                    {mine ? " · this is you" : ""}
                  </span>
                </p>
              )}
            </>
          )}
        </div>

        {mine && (
          <Button asChild variant="outline" size="sm" className="ml-auto self-start sm:hidden">
            <Link to="/settings">
              <LuSlidersHorizontal size={15} aria-hidden="true" />
              Settings
            </Link>
          </Button>
        )}

        {person && !mine && (
          <span className="ml-auto flex-none self-start pt-1">
            <FriendButton
              handle={person.handle}
              state={person.state}
              size="md"
              onChange={() => setStamp((n) => n + 1)}
            />
          </span>
        )}
      </header>

      {bare ? (
        <p className="mt-10 max-w-[46ch] text-[14px] leading-relaxed text-ink-2">
          Nothing archived yet.{" "}
          {mine && (
            <Link
              to="/archive"
              className="text-accent-text underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 ease-out hover:decoration-accent"
            >
              Add the first title
            </Link>
          )}
        </p>
      ) : (
        <div className="mt-9 max-sm:mt-8">
          <TotalsRail totals={person?.totals ?? null} loading={profile.loading} />
        </div>
      )}

      {!bare && person && (
        <div className="mt-9 max-sm:mt-8">
          {mine || friends ? (
            <div className="flex flex-col gap-10 max-sm:gap-8">
              {/* Their recent titles. Cards carry their handle, so a click opens their
                 copy. */}
              <Section
                title="Recently added"
                icon={<LuClock size={14} strokeWidth={2} />}
                aside={
                  <Link to={archivePath(person.handle)} className={SECTION_LINK}>
                    All {person.totals.items.toLocaleString()} titles
                  </Link>
                }
              >
                <PosterRail
                  items={lately.data?.items ?? []}
                  loading={lately.loading}
                  user={person.handle}
                />
              </Section>

              <div className="border-t border-line-soft">
                <OpenRow
                  to={statsPath(person.handle)}
                  icon={<LuChartColumn size={15} strokeWidth={2} />}
                  label="Stats"
                  sub={
                    person.totals.minutes > 0 ? `${fmt(person.totals.minutes)} watched` : undefined
                  }
                />
                {/* Lists have their own permission; private ones stay hidden even from
                   friends. */}
                <OpenRow
                  to={listsPath(person.handle)}
                  icon={<LuList size={15} strokeWidth={2} />}
                  label="Lists"
                />
              </div>
            </div>
          ) : (
            <p className="max-w-[46ch] border-t border-line-soft pt-5 text-[14px] leading-relaxed text-ink-2">
              {person.state === "incoming"
                ? `@${person.handle} sent you a request. Accept to see each other's archives.`
                : person.state === "outgoing"
                  ? `Waiting on @${person.handle}. Nothing of theirs opens until they accept.`
                  : `What @${person.handle} has watched is private. Become friends to read it.`}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/** A link row: what it is, how many, and an arrow. */
function OpenRow({
  to,
  icon,
  label,
  sub,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  sub?: string;
}) {
  return (
    <Link
      to={to}
      className="group -mx-2.5 flex items-center gap-3.5 rounded-sm border-b border-line-soft px-2.5 py-3.5 outline-none transition-colors duration-150 ease-out hover:bg-raised/25 focus-visible:bg-raised/25"
    >
      <span className="flex-none text-ink-3 transition-colors duration-150 ease-out group-hover:text-ink-2">
        {icon}
      </span>

      <span className="min-w-0 flex-1 text-[14px] text-ink transition-colors duration-150 ease-out group-hover:text-accent-text">
        {label}
      </span>

      {sub && <span className="flex-none font-mono text-[11.5px] text-ink-3">{sub}</span>}

      <LuChevronRight
        size={15}
        strokeWidth={2}
        aria-hidden="true"
        className="ml-1 flex-none text-ink-3/45 transition-colors duration-150 ease-out group-hover:text-ink-3"
      />
    </Link>
  );
}
