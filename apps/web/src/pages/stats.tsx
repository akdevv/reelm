import type { Status } from "@reelm/shared";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { LuBookmark, LuCheck, LuLayers, LuPlay, LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import EightyEight from "@/components/common/illustrations/eighty-eight";
import PageTitle from "@/components/common/page-title";
import StateShell, { Badge } from "@/components/common/state-shell";
import Report from "@/components/stats/report";
import StatsSkeleton from "@/components/stats/skeleton";
import { Button } from "@/components/ui/button";
import Tabs, { type Tab } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { archivePath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";

type Scope = Status | "all";

/**
 * Scopes for the stats page. "Watched" is the default. Icons match the archive's
 * statuses.
 */
const SCOPES: Tab<Scope>[] = [
  { value: "watched", label: "Watched", icon: <LuCheck size={13} strokeWidth={2.2} /> },
  { value: "watching", label: "Watching", icon: <LuPlay size={12} strokeWidth={2.2} /> },
  { value: "watchlist", label: "Watchlist", icon: <LuBookmark size={13} strokeWidth={2.2} /> },
  { value: "all", label: "All", icon: <LuLayers size={13} strokeWidth={2.2} /> },
];

export default function Stats() {
  const [scope, setScope] = useState<Scope>("watched");
  // Bumped to re-run the same request.
  const [attempt, setAttempt] = useState(0);
  // A friend's numbers: the same stats over their archive.
  const [params] = useSearchParams();
  const user = params.get("user") ?? undefined;

  const { data, loading, error } = useApi(
    (signal) => api.stats(scope, signal, user),
    [scope, attempt, user],
  );

  const switcher = (
    <Tabs
      accent
      // Full width when the tabs would overflow, compact when there's room.
      fill="mobile"
      label="Which titles to count"
      value={scope}
      options={SCOPES}
      onChange={setScope}
    />
  );

  return (
    <section>
      <title>{user ? `@${user}'s stats · Reelm` : "Stats · Reelm"}</title>
      <meta
        name="description"
        content="Hours watched, titles finished, your scores and favourite genres."
      />

      <PageTitle>Stats</PageTitle>

      {error ? (
        <StateShell
          className="max-sm:mt-0"
          art={
            <Badge icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />} />
          }
          title={user ? "Couldn't load those numbers" : "Couldn't load your numbers"}
          hint={error}
        >
          <Button variant="secondary" onClick={() => setAttempt((count) => count + 1)}>
            <LuRotateCw size={14} aria-hidden="true" />
            Try again
          </Button>
        </StateShell>
      ) : loading && !data ? (
        <StatsSkeleton />
      ) : data && data.counts.items === 0 ? (
        <>
          <div className="flex justify-center">{switcher}</div>
          <StateShell
            art={<EightyEight />}
            title="Nothing to count yet"
            hint={
              user
                ? `@${user} has no titles in this view.`
                : "Add a title to your archive or switch views to see your stats."
            }
          >
            <Button asChild>
              <Link to={user ? archivePath(user) : "/archive"}>
                {user ? `Open @${user}'s archive` : "Open your archive"}
              </Link>
            </Button>
          </StateShell>
        </>
      ) : (
        data && <Report data={data} scope={scope} control={switcher} />
      )}
    </section>
  );
}
