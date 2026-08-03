import type { ItemDetail } from "@reelm/shared";
import { LuCheck } from "react-icons/lu";

import { Label, Section } from "@/components/archive/item-fields";
import { api } from "@/lib/api";

/**
 * The one question a film never asks: how far in are you. Seasons are a bulk write on
 * the server, so they commit on the toggle rather than on Save — and the server
 * re-derives the item's status from them, which is why the caller reloads after.
 */
export default function Seasons({
  detail,
  busy,
  run,
  onWritten,
}: {
  detail: ItemDetail;
  busy: boolean;
  run: (write: () => Promise<unknown>, after: () => void) => void;
  /** Fires after a season write lands, so the item (and its derived status) can catch up. */
  onWritten: () => void;
}) {
  // Distinct episodes per season: a rewatch is one episode, not two.
  const seen = new Map<number | null, Set<number | null>>();
  for (const watch of detail.watches ?? []) {
    const episodes = seen.get(watch.season) ?? new Set<number | null>();
    episodes.add(watch.episode);
    seen.set(watch.season, episodes);
  }
  const watched = (season: number, episodes: number) =>
    episodes > 0 && (seen.get(season)?.size ?? 0) >= episodes;

  const seasons = detail.seasons ?? [];
  // Season 0 is specials: trackable, but it never blocks completion.
  const runs = seasons.filter((season) => season.season > 0);
  const complete = runs.filter((season) => watched(season.season, season.episodes));
  const unseen = runs.filter((season) => !watched(season.season, season.episodes));

  if (seasons.length === 0) return null;

  const mark = (season: number, next: boolean) =>
    run(() => api.watch.season({ itemId: detail.id, season, watched: next }), onWritten);

  // ponytail: one call per season, no bulk endpoint. Fine at TV-sized numbers.
  const markAll = () =>
    run(async () => {
      for (const season of unseen) {
        await api.watch.season({ itemId: detail.id, season: season.season, watched: true });
      }
    }, onWritten);

  const count = (
    <span className="font-mono text-[11px] text-ink-3">
      <span className="text-ink-2">{complete.length}</span> of {runs.length}
    </span>
  );

  const pills = (
    // Content-width pills, tinted rather than filled — the solid accent stays the score's.
    <div className="flex flex-wrap gap-1.5">
      {seasons.map((season) => {
        const on = watched(season.season, season.episodes);
        return (
          <button
            key={season.season}
            type="button"
            disabled={busy}
            aria-pressed={on}
            aria-label={`Season ${season.season}, ${season.episodes} episodes${on ? ", watched" : ""}`}
            title={`${season.episodes} episode${season.episodes === 1 ? "" : "s"}`}
            onClick={() => mark(season.season, !on)}
            className={`inline-flex h-7 items-center gap-1.5 rounded-[5px] border px-2.5 font-mono text-[11px] whitespace-nowrap outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96] disabled:opacity-60 max-sm:h-9 max-sm:px-3 max-sm:text-[12px] ${
              on
                ? "border-accent/45 bg-accent-wash text-accent-text"
                : "border-line-soft bg-raised text-ink-3 hover:border-line hover:text-ink-2"
            }`}
          >
            {/* The tick sits in a fixed slot, so toggling never reflows the row. */}
            <LuCheck
              size={11}
              strokeWidth={3}
              aria-hidden="true"
              className={`transition-opacity duration-150 ease-out ${on ? "opacity-100" : "opacity-0"}`}
            />
            {season.season === 0 ? "Specials" : `S${season.season}`}
          </button>
        );
      })}
    </div>
  );

  return (
    <Section
      label="Seasons watched"
      className="pb-0"
      aside={
        <>
          <Label>{count}</Label>
          {unseen.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={markAll}
              className="ml-auto font-mono text-[11px] text-ink-3 transition-colors duration-150 ease-out hover:text-ink disabled:opacity-50"
            >
              mark all
            </button>
          )}
        </>
      }
    >
      {pills}
    </Section>
  );
}
