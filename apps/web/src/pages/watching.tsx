import { useState } from "react";
import { Link } from "react-router";
import type { WatchingRow, WatchingState } from "@reelm/shared";
import { LuCheck, LuChevronRight, LuClock, LuPause, LuPlay, LuTv } from "react-icons/lu";

import Poster from "@/components/common/poster";
import StateShell, { Badge } from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { since } from "@/lib/date";
import { runtime } from "@/lib/item";
import { itemPath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";

const episodeLabel = (season: number, episode: number) => `S${season} E${episode}`;

/** "Thu 12 Mar", or "in 3 days" when that says more. Air dates are calendar days. */
function airs(date: string | null) {
  if (!date) return "no date yet";
  const at = Date.parse(`${date}T00:00:00Z`);
  const days = Math.round((at - Date.parse(new Date().toISOString().slice(0, 10))) / 86_400_000);
  if (days === 0) return "airs today";
  if (days === 1) return "airs tomorrow";
  if (days > 1 && days < 7) return `airs in ${days} days`;
  return `airs ${new Date(at).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })}`;
}

const GROUPS: { state: WatchingState; title: string; icon: React.ReactNode; empty?: string }[] = [
  { state: "ready", title: "Ready to watch", icon: <LuPlay size={14} strokeWidth={2} /> },
  {
    state: "waiting",
    title: "Waiting on new episodes",
    icon: <LuClock size={14} strokeWidth={2} />,
  },
  { state: "paused", title: "Paused", icon: <LuPause size={14} strokeWidth={2} /> },
];

/**
 * Everything you are part-way through, sorted by what you can do about it.
 *
 * The home shelf could only say "S3 E5" — which reads the same whether the episode is
 * sitting there waiting or won't air until spring. Here those are different groups:
 * what you can put on tonight, what you are caught up on and when it is back, and what
 * you drifted away from a month or more ago.
 */
export default function Watching() {
  // Bumped after logging an episode, so the list refetches with it ticked.
  const [version, setVersion] = useState(0);
  const { data, loading, error } = useApi((signal) => api.items.watching(100, signal), [version]);
  const rows = data ?? [];

  return (
    <section className="mx-auto max-w-3xl">
      <title>Watching | Reelm.</title>

      <header>
        <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
          Watching<span className="text-accent-text">.</span>
        </h1>
        {data && rows.length > 0 && (
          <p className="mt-3 font-mono text-[12px] text-ink-3">
            {count(rows, "ready")} ready · {count(rows, "waiting")} waiting ·{" "}
            {count(rows, "paused")} paused
          </p>
        )}
      </header>

      {loading && !data ? (
        <div className="mt-10 flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 rounded-md border border-line-soft p-3.5"
            >
              <Skeleton className="aspect-2/3 w-14 flex-none rounded-sm" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-3.5 w-1/2" />
                <Skeleton className="mt-3 h-1.5 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <StateShell
          art={<Badge icon={<LuTv size={20} strokeWidth={1.8} className="text-ink-3" />} />}
          title="Nothing on the go"
          hint="Tick an episode of any show in your archive and it shows up here, with the next one ready."
        >
          <Button asChild variant="secondary">
            <Link to="/archive?type=show">Your shows</Link>
          </Button>
        </StateShell>
      ) : (
        <div className="mt-10 flex flex-col gap-10 max-sm:mt-8 max-sm:gap-8">
          {GROUPS.map(({ state, title, icon }) => {
            const group = rows.filter((row) => row.state === state);
            if (!group.length) return null;
            return (
              <Section key={state} title={title} icon={icon}>
                <ul className="flex flex-col gap-2.5">
                  {group.map((row, index) => (
                    <WatchingCard
                      key={row.id}
                      row={row}
                      index={index}
                      onLogged={() => setVersion((n) => n + 1)}
                    />
                  ))}
                </ul>
              </Section>
            );
          })}
        </div>
      )}

      {error && <p className="mt-6 font-mono text-[11.5px] text-danger">{error}</p>}
    </section>
  );
}

const count = (rows: WatchingRow[], state: WatchingState) =>
  rows.filter((row) => row.state === state).length;

function WatchingCard({
  row,
  index,
  onLogged,
}: {
  row: WatchingRow;
  index: number;
  onLogged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const done = row.total > 0 ? Math.min(row.watched / row.total, 1) : 0;
  const canLog = row.type === "show" && row.next && row.state !== "waiting";

  /** The one thing this page is for: tick the next episode without opening the show. */
  const log = async () => {
    if (!row.next || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await api.watch.add({ itemId: row.id, season: row.next.season, episode: row.next.episode });
      onLogged();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const facts =
    row.type === "film"
      ? [row.runtime ? runtime(row.runtime) : null, since(row.lastAt)]
      : row.state === "waiting"
        ? [
            row.nextAir
              ? `${episodeLabel(row.nextAir.season, row.nextAir.episode)} ${airs(row.nextAir.date)}`
              : "no new episodes announced",
            `${row.watched} of ${row.total} seen`,
          ]
        : [
            row.available > 0 ? `${row.available} unwatched` : null,
            row.lastAt ? `last ${since(row.lastAt)}` : null,
          ];

  return (
    <li
      style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
      className="flex animate-[rise_300ms_var(--ease-out)_backwards] items-center gap-2 rounded-md border border-line-soft bg-surface/40 pr-2.5 transition-[border-color,background-color] duration-200 ease-out hover:border-line hover:bg-surface"
    >
      <Link
        to={itemPath(row)}
        className="group flex min-w-0 flex-1 items-center gap-4 rounded-md p-3.5 outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
      >
        <Poster
          path={row.posterPath}
          title={row.title}
          size="w185"
          monogram="text-[16px]"
          className={`w-14 flex-none rounded-sm shadow-card ring-1 ring-ink/10 ${
            row.state === "paused" ? "opacity-60 grayscale-[40%]" : ""
          }`}
        />

        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate text-[14.5px] font-medium tracking-[-0.01em] text-ink transition-colors duration-200 ease-out group-hover:text-accent-text">
              {row.title}
            </span>
            {row.next && row.state !== "waiting" && (
              <span className="flex-none font-mono text-[12px] text-accent-text tabular-nums">
                {episodeLabel(row.next.season, row.next.episode)}
              </span>
            )}
          </span>

          {row.total > 0 && (
            <span
              aria-hidden="true"
              className="mt-2.5 block h-1 w-full overflow-hidden rounded-full bg-line"
            >
              <span
                className={`block h-full rounded-full transition-[width] duration-500 ease-soft motion-reduce:transition-none ${
                  row.state === "ready" ? "bg-accent" : "bg-ink-3/60"
                }`}
                style={{ width: `${Math.round(done * 100)}%` }}
              />
            </span>
          )}

          <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] leading-none text-ink-3">
            {facts.filter(Boolean).map((fact, position) => (
              <span key={fact} className="flex items-center gap-2">
                {position > 0 && (
                  <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />
                )}
                {fact}
              </span>
            ))}
            {failed && <span className="text-danger">didn't save, try again</span>}
          </span>
        </span>
      </Link>

      {canLog ? (
        <button
          type="button"
          onClick={() => void log()}
          disabled={busy}
          aria-label={`Mark ${row.title} ${episodeLabel(row.next!.season, row.next!.episode)} watched`}
          title={`Mark ${episodeLabel(row.next!.season, row.next!.episode)} watched`}
          className="grid size-10 flex-none cursor-pointer place-items-center rounded-full border border-line text-ink-2 outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-accent/60 hover:bg-accent/12 hover:text-accent-text focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.92] disabled:opacity-50"
        >
          <LuCheck size={16} strokeWidth={2.4} />
        </button>
      ) : (
        <LuChevronRight
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className="mr-1 flex-none text-ink-3/45"
        />
      )}
    </li>
  );
}
