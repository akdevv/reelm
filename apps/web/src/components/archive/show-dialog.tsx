import { LuCheck } from "react-icons/lu";

import Dialog from "@/components/ui/dialog";
import {
  CloseButton,
  Footer,
  Head,
  Label,
  ScoreChips,
  Section,
  StatusSeg,
  TagBox,
  Verdict,
} from "@/components/archive/item-fields";
import { useItemDraft } from "@/components/archive/use-item-draft";
import { api } from "@/lib/api";

/**
 * A show is a film plus the question a film never asks: how far in are you. Seasons
 * are a bulk write on the server, so they commit on the toggle rather than on Save —
 * and the server re-derives the status from them, which is why the item reloads after.
 */
export default function ShowDialog({
  id,
  onClose,
  onChanged,
}: {
  id: number;
  onClose: () => void;
  onChanged: () => void;
}) {
  const { detail, draft, loading, error, busy, dirty, edit, run, reload, save, remove } =
    useItemDraft(id);

  const done = () => {
    onChanged();
    onClose();
  };

  /** Imported rows carry a tmdbKey and nothing else; this fills the rest in. */
  const refresh = () => {
    if (detail?.tmdbKey) run(() => api.meta.refresh(detail.tmdbKey!), reload);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    // A focused control owns its own Enter — the shortcut is for the dialog at rest.
    const tag = (event.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "BUTTON") return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (dirty) save(done);
    } else if (/^[0-9]$/.test(event.key) && draft && draft.status !== "watchlist") {
      edit({ score: event.key === "0" ? 10 : Number(event.key) });
    }
  };

  // Distinct episodes per season: a rewatch is one episode, not two.
  const seen = new Map<number | null, Set<number | null>>();
  for (const watch of detail?.watches ?? []) {
    const episodes = seen.get(watch.season) ?? new Set<number | null>();
    episodes.add(watch.episode);
    seen.set(watch.season, episodes);
  }
  const watchedSeason = (season: number, episodes: number) =>
    episodes > 0 && (seen.get(season)?.size ?? 0) >= episodes;

  const seasons = detail?.seasons ?? [];
  // Season 0 is specials: trackable, but it never blocks completion.
  const runs = seasons.filter((season) => season.season > 0);
  const complete = runs.filter((season) => watchedSeason(season.season, season.episodes));
  const unseen = runs.filter((season) => !watchedSeason(season.season, season.episodes));

  const mark = (season: number, watched: boolean) =>
    run(
      () => api.watch.season({ itemId: id, season, watched }),
      () => {
        reload();
        onChanged();
      },
    );

  // ponytail: one call per season, no bulk endpoint. Fine at TV-sized numbers.
  const markAll = () =>
    run(
      async () => {
        for (const season of unseen) {
          await api.watch.season({ itemId: id, season: season.season, watched: true });
        }
      },
      () => {
        reload();
        onChanged();
      },
    );

  return (
    <Dialog open onClose={onClose} label="Show">
      <div className="relative" onKeyDown={onKeyDown}>
        <CloseButton onClick={onClose} />

        {!detail || !draft ? (
          <p className="px-4.5 py-16 text-center text-[13px] text-ink-2">
            {loading ? "Loading…" : (error ?? "That title could not be loaded.")}
          </p>
        ) : (
          <div className="max-h-[86vh] overflow-y-auto">
            <Head detail={detail} busy={busy} onRefresh={refresh} />

            <Section label="Status" className="pb-0">
              <StatusSeg
                value={draft.status}
                options={["watchlist", "watching", "watched", "dropped"]}
                onChange={(status) => edit({ status })}
              />
            </Section>

            {seasons.length > 0 && (
              <Section
                label="Seasons watched"
                className="pb-0"
                aside={
                  <>
                    <Label>
                      <span className="text-ink-2">{complete.length}</span> of {runs.length}
                    </Label>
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
                {/* Content-width pills, tinted rather than filled — the solid accent stays the score's. */}
                <div className="flex flex-wrap gap-1.5">
                  {seasons.map((season) => {
                    const on = watchedSeason(season.season, season.episodes);
                    return (
                      <button
                        key={season.season}
                        type="button"
                        disabled={busy}
                        aria-pressed={on}
                        aria-label={`Season ${season.season}, ${season.episodes} episodes${on ? ", watched" : ""}`}
                        title={`${season.episodes} episode${season.episodes === 1 ? "" : "s"}`}
                        onClick={() => mark(season.season, !on)}
                        className={`inline-flex h-7.5 items-center gap-1.5 rounded-[7px] border px-2.5 font-mono text-[12px] outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] disabled:opacity-60 ${
                          on
                            ? "border-accent/40 bg-accent-wash text-accent-text"
                            : "border-line-soft bg-canvas text-ink-3 hover:border-line hover:text-ink-2"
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
              </Section>
            )}

            {draft.status !== "watchlist" && (
              <>
                <Section label="Did you like it?" className="pb-0">
                  <Verdict value={draft.liked} onChange={(liked) => edit({ liked })} />
                </Section>

                <Section
                  label="Score"
                  className="pb-0"
                  aside={
                    draft.score !== null && (
                      <button
                        type="button"
                        onClick={() => edit({ score: null })}
                        className="ml-auto font-mono text-[11px] text-ink-3 transition-colors duration-150 ease-out hover:text-ink"
                      >
                        clear
                      </button>
                    )
                  }
                >
                  <ScoreChips value={draft.score} onChange={(score) => edit({ score })} />
                </Section>
              </>
            )}

            <Section label="Tags">
              <TagBox tags={draft.tags} onChange={(tags) => edit({ tags })} />
            </Section>

            {error && (
              <p className="px-4.5 pb-3 text-[12.5px] text-danger" role="alert">
                {error}
              </p>
            )}

            <Footer
              busy={busy}
              dirty={dirty}
              onClose={onClose}
              onSave={() => save(done)}
              onRemove={() => remove(done)}
            />
          </div>
        )}
      </div>
    </Dialog>
  );
}
