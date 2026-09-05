import type { Status } from "@reelm/shared";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { LuBookmark, LuCheck, LuLayers, LuPlay, LuRotateCw, LuTriangleAlert } from "react-icons/lu";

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
 * "Watched" is the honest default: hours you only intend to spend are not hours spent.
 *
 * The glyphs are the archive's, not new ones — a tick is "watched" everywhere in the app,
 * and a scope switch that invented its own marks would make the same four states look like
 * four different things depending on which page you were standing on.
 */
const SCOPES: Tab<Scope>[] = [
  { value: "watched", label: "Watched", icon: <LuCheck size={13} strokeWidth={2.2} /> },
  { value: "watching", label: "Watching", icon: <LuPlay size={12} strokeWidth={2.2} /> },
  { value: "watchlist", label: "Watchlist", icon: <LuBookmark size={13} strokeWidth={2.2} /> },
  { value: "all", label: "All", icon: <LuLayers size={13} strokeWidth={2.2} /> },
];

export default function Stats() {
  const [scope, setScope] = useState<Scope>("watched");
  // Bumped to re-run the same request; setting scope to what it already is would not.
  const [attempt, setAttempt] = useState(0);
  // A friend's numbers are these numbers, folded over their archive instead of yours.
  const [params] = useSearchParams();
  const user = params.get("user") ?? undefined;

  const { data, loading, error } = useApi(
    (signal) => api.stats(scope, signal, user),
    [scope, attempt, user],
  );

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
      <title>{user ? `@${user}'s numbers | Reelm.` : "The numbers | Reelm."}</title>
      <meta
        name="description"
        content="Hours watched, titles finished, how the scores fall and which genres take the time."
      />

      {error ? (
        <StateShell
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
        <div className="mx-auto my-32 text-center">
          <p className="font-display text-[34px] leading-tight text-ink">
            {user ? `@${user} has nothing ` : "Nothing "}
            {scope === "watchlist" ? "queued" : "watched"} yet.
          </p>
          {!user && (
            <p className="mt-1.5 font-mono text-[12px] text-ink-3">
              add a title and it shows up here
            </p>
          )}
          <Button asChild className="mt-6">
            <Link to={user ? archivePath(user) : "/archive"}>
              {user ? `Open @${user}'s archive` : "Open your archive"}
            </Link>
          </Button>
        </div>
      ) : (
        data && <Report data={data} scope={scope} control={switcher} />
      )}
    </section>
  );
}
