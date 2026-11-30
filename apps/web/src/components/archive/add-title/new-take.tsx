import type { SearchResult } from "@reelm/shared";
import { useState } from "react";
import { LuStar } from "react-icons/lu";

import FactRow from "@/components/common/fact-row";
import Poster from "@/components/common/poster";
import PosterWash from "@/components/common/poster-wash";
import TakeForm from "@/components/take/take-form";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { runtime, STATUSES_FOR } from "@/lib/item";
import { filmTmdbId, showTmdbId } from "@/lib/tmdb";
import { useApi } from "@/lib/use-api";
import type { Draft } from "@/lib/use-item-draft";

/**
 * The second half of adding a title. Picking one off a search list already tells us what
 * it is; the only thing left is what *you* say about it — and asking for that here means a
 * title never lands in the archive as a bare row you have to go and open.
 *
 * TMDB fills in behind the pick, so the form is usable the instant it opens and only gets
 * richer: the search row already supplied the title and poster, and the synopsis, genres
 * and runtime arrive against a skeleton.
 */
export default function NewTake({
  result,
  busy,
  error,
  onBack,
  onSave,
}: {
  result: SearchResult;
  busy: boolean;
  error: string | null;
  onBack: () => void;
  onSave: (draft: Draft) => void;
}) {
  // Watched by default: you are usually filing something you have just seen, and the one
  // status that needs no further answers is not the one worth optimising for.
  const [draft, setDraft] = useState<Draft>({
    status: "watched",
    liked: null,
    score: null,
    tags: [],
    note: "",
    watchedOn: null,
  });

  const show = result.type === "show";
  const tmdbId = show ? showTmdbId(result.tmdbKey) : filmTmdbId(result.tmdbKey);

  const { data: detail, loading } = useApi(
    (signal) =>
      !tmdbId
        ? Promise.resolve(null)
        : show
          ? api.tmdb.show(tmdbId, signal)
          : api.tmdb.film(tmdbId, signal),
    [tmdbId, show],
  );

  const genres = (detail?.genres ?? []).slice(0, 3).map((genre) => genre.name);
  const minutes = detail?.runtime ?? detail?.episode_run_time?.[0] ?? null;
  const rating = detail?.vote_average ?? result.voteAverage ?? null;

  return (
    <div className="relative flex max-h-[88vh] flex-col">
      <PosterWash path={result.posterPath} />

      <div className="relative min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <div className="flex items-start gap-4 p-5 max-sm:gap-3.5 max-sm:p-4 max-sm:pt-7">
          <DialogClose floating label="Back to search" disabled={busy} onClick={onBack} />

          <Poster
            path={result.posterPath}
            title={result.title}
            size="w342"
            monogram="text-[22px]"
            className="w-24 flex-none rounded-sm shadow-card ring-1 ring-ink/10 max-sm:w-20"
          />

          {/* Everything the title has to say lives in this one column beside the poster.
              Running the synopsis full-width underneath left the poster's bottom half with
              nothing next to it, and the header read as two ragged blocks instead of one.
              Now the column fills the poster's height. */}
          <div className="flex min-w-0 flex-1 flex-col gap-2.5 pr-8 [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:[text-shadow:none]">
            {/* The serif, as on the title's own page — this is a name, not a field value. */}
            <h2 className="font-display text-[27px] leading-[1.08] tracking-[-0.015em] text-balance text-ink max-sm:text-[22px]">
              {result.title}
            </h2>

            <FactRow
              className="font-mono text-[11.5px] text-ink-2 max-sm:text-[11px]"
              dotClassName="text-ink-3/40"
              facts={[
                result.year ? String(result.year) : null,
                show ? "Series" : "Film",
                minutes ? `${runtime(minutes)}${show ? "/ep" : ""}` : null,
                show && detail?.number_of_seasons
                  ? `${detail.number_of_seasons} season${detail.number_of_seasons === 1 ? "" : "s"}`
                  : null,
                rating ? (
                  <span className="flex items-center gap-1.5">
                    <LuStar
                      size={11}
                      fill="currentColor"
                      strokeWidth={0}
                      aria-hidden="true"
                      className="translate-y-px text-accent-text"
                    />
                    <span className="tabular-nums text-ink">{rating.toFixed(1)}</span>
                  </span>
                ) : null,
              ]}
            />

            {/* Slashed mono, as the film page sets them — but a step quieter than the facts
                above, or two grey mono lines stack into one grey block. */}
            {genres.length > 0 && (
              <p className="truncate font-mono text-[10px] tracking-[0.12em] text-ink-2/80 uppercase">
                {genres.join("  /  ")}
              </p>
            )}

            {loading && !detail ? (
              <div className="mt-1 flex flex-col gap-2">
                <Skeleton className="h-2.5 w-full" />
                <Skeleton className="h-2.5 w-4/5" />
              </div>
            ) : (
              detail?.overview && (
                <p className="mt-0.5 line-clamp-3 text-[12.5px] leading-relaxed text-ink-2 max-sm:line-clamp-2">
                  {detail.overview}
                </p>
              )
            )}
          </div>
        </div>

        {/* Your half. One hairline and the tiles' own weight separate it — the tinted band
            that used to be here read as a black bar wherever the wash ended above. */}
        <div className="border-t border-line-soft px-5 py-5 max-sm:px-4">
          <TakeForm
            kind={result.type}
            draft={draft}
            statuses={STATUSES_FOR(result.type)}
            busy={busy}
            onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
          />
        </div>
      </div>

      {error && (
        <p className="relative flex-none px-5 pt-3 text-[12.5px] text-danger" role="alert">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button variant="ghost" size="sm" disabled={busy} onClick={onBack}>
          Cancel
        </Button>
        <Button size="sm" disabled={busy} onClick={() => onSave(draft)}>
          {busy ? "Adding…" : "Add"}
        </Button>
      </DialogFooter>
    </div>
  );
}
