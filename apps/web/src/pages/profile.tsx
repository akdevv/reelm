import { useState } from "react";
import { Link, useParams } from "react-router";
import { SiGithub } from "react-icons/si";
import {
  LuChartColumn,
  LuChevronRight,
  LuClock,
  LuDownload,
  LuList,
  LuLogOut,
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

/** "September 2026" — a join date is a season, not a timestamp. */
const joined = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "long", year: "numeric" });

/**
 * Who someone is, what their archive adds up to, and — on your own page — the account
 * controls that live nowhere else.
 *
 * Everyone sees the same top half: the name, the handle, the join date and the size of
 * the archive. Size is not taste, so it is public. What is *in* the archive — the titles,
 * the scores, the notes — needs an accepted friendship, and the two links that reach it
 * only appear once there is one.
 */
export default function Profile() {
  const { handle = "" } = useParams();
  const { user: me, signOut } = useSession();
  const [stamp, setStamp] = useState(0);

  const profile = useApi((signal) => api.users.get(handle, signal), [handle, stamp]);

  const person = profile.data;
  const mine = !!person && me?.id === person.id;
  const friends = person?.state === "friends";
  const bare = !!person && person.totals.items === 0;

  /**
   * Whose shelves to fetch, or nothing. An archive opens on an accepted friendship, so
   * these calls are only made once the profile above says there is one — and never for
   * your own page, where the navbar already leads everywhere they would.
   */
  const shelf = !mine && friends && !bare ? handle : null;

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
      <title>{person ? `${person.name ?? person.handle} | Reelm.` : "Profile | Reelm."}</title>

      <header className="flex items-center gap-5 max-sm:gap-4">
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

        <div className="min-w-0">
          {profile.loading ? (
            <>
              <Skeleton className="h-9 w-52" />
              <Skeleton className="mt-3 h-3 w-40" />
            </>
          ) : (
            <>
              <h1 className="font-display text-[44px] leading-[1.05] text-balance wrap-break-word text-ink max-sm:text-[30px]">
                {person?.name ?? handle}
                <span className="text-accent-text">.</span>
              </h1>

              {person && (
                <p className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                  {/* The handle is the identifier, so it gets an object; the rest is prose. */}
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

        {/* The one control that changes anything about somebody else, at the top right of
            the only page that is about them. */}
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

      {/* A friend's archive is browsable, in the same grid and the same numbers as your
          own — nothing here is a second, smaller version of a page that already exists. */}
      {!mine && !bare && person && (
        <div className="mt-9 max-sm:mt-8">
          {friends ? (
            <div className="flex flex-col gap-10 max-sm:gap-8">
              {/* Their titles, on the same shelf the home page sets its own on. The cards
                  carry their handle, so a click opens their copy rather than yours. */}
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

              {/* The two other places of theirs worth opening. No heading over them: the
                  rows say what they are, and a section title for two links was furniture. */}
              <div className="border-t border-line-soft">
                <OpenRow
                  to={statsPath(person.handle)}
                  icon={<LuChartColumn size={15} strokeWidth={2} />}
                  label="Stats"
                  sub={
                    person.totals.minutes > 0 ? `${fmt(person.totals.minutes)} watched` : undefined
                  }
                />
                {/* Their lists are a separate permission from their archive — a private
                    one stays shut even here, and that page says so if there are none. */}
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
                ? `@${person.handle} sent you a request. Accept it and their archive opens — and yours to them.`
                : person.state === "outgoing"
                  ? `Waiting on @${person.handle}. Nothing of theirs opens until they accept.`
                  : `What @${person.handle} has watched is private. Become friends to read it.`}
            </p>
          )}
        </div>
      )}

      {mine && (
        <div className="mt-10 max-sm:mt-8">
          <Account handle={person?.handle ?? handle} onSignOut={signOut} />
        </div>
      )}
    </section>
  );
}

/** A way further in, set as a ruled row: what it is, how much of it, and a way through. */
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

/**
 * The account block, on your own page only.
 *
 * These four had no home: the handle is only visible here, the GitHub connection nowhere at
 * all, export was buried in the archive toolbar's overflow menu, and signing out lived in a
 * dropdown you had to know about.
 */
function Account({ handle, onSignOut }: { handle: string; onSignOut: () => Promise<void> }) {
  return (
    <Section title="Account" icon={<SiGithub size={13} />}>
      <dl className="border-t border-line-soft">
        <Row label="Handle">
          <span className="font-mono text-[12.5px] text-ink">@{handle}</span>
        </Row>

        <Row label="Signed in with">
          <span className="flex items-center gap-2 text-[13px] text-ink-2">
            <SiGithub size={13} aria-hidden="true" className="text-ink-3" />
            GitHub
          </span>
        </Row>

        <Row label="Your data">
          <span className="flex items-center gap-4">
            {(["json", "csv"] as const).map((format) => (
              <a
                key={format}
                href={api.data.exportUrl(format)}
                download
                className="flex items-center gap-1.5 font-mono text-[11.5px] text-ink-2 underline decoration-line decoration-1 underline-offset-4 outline-none transition-colors duration-150 ease-out hover:text-ink hover:decoration-ink-3 focus-visible:text-ink focus-visible:decoration-accent"
              >
                <LuDownload size={12} aria-hidden="true" />
                {format}
              </a>
            ))}
          </span>
        </Row>

        <Row label="Session">
          <Button variant="ghost" size="sm" className="-ml-3" onClick={() => void onSignOut()}>
            <LuLogOut size={13} aria-hidden="true" />
            Log out
          </Button>
        </Row>
      </dl>
    </Section>
  );
}

/** Ruled rows, the way every other list of facts in this app is set. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-line-soft py-3.5">
      <dt className="font-mono text-[10.5px] tracking-[0.09em] text-ink-3 uppercase">{label}</dt>
      <dd className="flex min-w-0 justify-end">{children}</dd>
    </div>
  );
}
