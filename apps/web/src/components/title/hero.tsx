import type { ItemDetail } from "@reelm/shared";
import {
  LuArrowUpRight,
  LuDownload,
  LuListPlus,
  LuPencil,
  LuPlay,
  LuStar,
  LuTrash2,
} from "react-icons/lu";

import FactRow from "@/components/common/fact-row";
import { runtime } from "@/lib/item";
import Poster from "@/components/common/poster";
import Skeleton from "@/components/ui/skeleton";
import Menu, { MenuItem, MenuRule } from "@/components/ui/menu";
import { posterUrl } from "@/lib/api";
import { backdropSrcSet, tmdbImage, trailerUrl, type TmdbTitle } from "@/lib/tmdb";

/**
 * One filled thing and a row of plain words. The hierarchy is fill against no fill —
 * two kinds of pill only ever reads as two kinds of noise.
 */
const PRIMARY =
  "group inline-flex h-9 items-center gap-2 rounded-[8px] bg-ink px-4 text-[12.5px] font-medium tracking-[-0.01em] text-canvas shadow-frame outline-none transition-[opacity,transform] duration-150 ease-out hover:opacity-90 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:scale-[0.97]";

/** Set like the genre line above it, so the block reads in one voice. */
const REF =
  "group inline-flex h-9 items-center gap-1.5 font-mono text-[10.5px] tracking-[0.11em] text-ink-3 uppercase outline-none transition-colors duration-150 ease-out hover:text-ink focus-visible:text-ink focus-visible:underline focus-visible:underline-offset-4 disabled:opacity-50";

/** Up and to the right, a pixel, on the way out of the page. */
const ARROW =
  "flex-none opacity-55 transition-[opacity,transform] duration-150 ease-out group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100";

/**
 * The page's opening shot: TMDB's backdrop bled to the edges and dissolved into the
 * canvas, the poster standing in front of it, and the few facts worth reading first.
 */
export default function TitleHero({
  detail,
  tmdb,
  loading,
  busy,
  onRefresh,
  onEdit,
  onAddToList,
  onRemove,
  readOnly = false,
}: {
  detail: ItemDetail;
  tmdb: TmdbTitle | null;
  /** TMDB is still in flight; the archive's own facts are already on screen. */
  loading: boolean;
  busy: boolean;
  onRefresh: () => void;
  onEdit: () => void;
  /** Absent for a manual entry: a list is keyed by tmdbKey, so there is nothing to file. */
  onAddToList?: () => void;
  onRemove: () => void;
  /** A friend's title is a reading. Nothing here writes, so nothing here is offered. */
  readOnly?: boolean;
}) {
  const { meta } = detail;
  const backdrop = tmdbImage(tmdb?.backdrop_path, "w1280");
  const wash = posterUrl(meta?.posterPath ?? null, "w342");
  // Backdrop if TMDB has one, the poster blown out of focus if it doesn't, nothing if
  // we have neither — and the layout collapses rather than leaving a grey band.
  const art = backdrop ?? wash;

  const trailer = trailerUrl(tmdb);
  const imdbId = meta?.imdbId ?? tmdb?.imdb_id ?? tmdb?.external_ids?.imdb_id;
  const tmdbId = detail.tmdbKey?.split(":")[1];
  // A show has no runtime, only the length of one of its episodes.
  const minutes = meta?.runtime ?? tmdb?.runtime ?? tmdb?.episode_run_time?.[0] ?? null;
  const rating = tmdb?.vote_average ?? meta?.voteAverage ?? null;

  const facts = [
    rating !== null && (
      <span className="inline-flex items-baseline gap-1.5 text-ink-2">
        <LuStar
          size={11}
          fill="currentColor"
          strokeWidth={0}
          aria-hidden="true"
          className="translate-y-px text-accent-text"
        />
        <span className="tabular-nums">{rating.toFixed(1)}</span>
        {tmdb?.vote_count ? (
          <span className="text-ink-3">({tmdb.vote_count.toLocaleString()})</span>
        ) : null}
      </span>
    ),
    detail.year,
    minutes ? runtime(minutes) : null,
  ].filter(Boolean);

  return (
    <header className="relative -mt-5 sm:-mt-12">
      {art && (
        <div
          aria-hidden="true"
          // Edge to edge of the viewport, and up past the navbar to the very top: the
          // page's 24px of padding plus the 56px bar is the 80px it has to climb. The
          // navbar is sticky and frosted, so it sits on the image rather than above it.
          // The phone band is sized to end where the poster does — short of that the
          // poster hung off the bottom of the image with its feet on bare canvas.
          className="pointer-events-none absolute -top-20 left-1/2 h-[600px] w-screen -translate-x-1/2 overflow-hidden max-sm:h-[430px]"
        >
          <img
            src={art}
            srcSet={backdrop ? backdropSrcSet(tmdb?.backdrop_path) : undefined}
            sizes="100vw"
            alt=""
            fetchPriority="high"
            // On paper the same still comes back milky: the scrims are near-white, and
            // white laid over a light image doesn't darken it, it drains it. A touch of
            // contrast puts back what the veil takes out.
            className={`size-full object-cover object-top [mask-image:linear-gradient(to_bottom,black_0%,black_42%,transparent_96%)] light:[mask-image:linear-gradient(to_bottom,black_0%,black_52%,transparent_97%)] light:contrast-[1.08] light:saturate-[1.06] ${
              backdrop ? "" : "scale-150 opacity-45 blur-3xl saturate-150 transform-gpu"
            }`}
          />

          {/* Frosted, and only where the words are. The blur is masked to the lower
              half so the top of the frame stays sharp — the backdrop is the one picture
              on the page and blurring all of it would waste it, while the part the title
              and the facts sit on wants to be glass, not photograph. */}
          <div className="absolute inset-0 backdrop-blur-2xl [mask-image:radial-gradient(ellipse_42%_34%_at_22%_72%,black_0%,black_46%,transparent_86%)]" />

          {/* Carries the image down into the page. No top scrim — the frosted navbar is
              already the only thing sitting on that part of the image. */}
          <div className="absolute inset-0 bg-linear-to-t from-canvas via-canvas/50 to-canvas/5 light:via-canvas/26 light:to-transparent" />
          {/* The words only sit on the image on a desktop, so only a desktop needs this.
              Nearly gone on paper: the title block sits low enough that the vertical
              scrim above has already reached page colour by the time it gets there, so
              this one was fogging the middle of the frame to protect text that was
              never on it. What is left is a hint under the left edge, nothing more. */}
          <div className="absolute inset-0 hidden bg-linear-to-r from-canvas/90 via-canvas/30 to-transparent sm:block light:from-canvas/45 light:via-canvas/4" />
        </div>
      )}

      {/* Side by side where there is width for it; stacked on a phone, so a long title
          gets the whole column instead of eleven characters a line. */}
      <div
        className={`relative flex items-end gap-7 max-sm:flex-col max-sm:items-start max-sm:gap-4 ${
          art ? "pt-58 max-sm:pt-38" : "pt-2"
        }`}
      >
        <Poster
          path={meta?.posterPath ?? null}
          title={detail.title}
          size="w342"
          monogram="text-[40px]"
          className="w-46 flex-none rounded-sm shadow-card ring-1 ring-ink/10 max-sm:w-30"
        />

        <div className="min-w-0 flex-1 pb-1.5 max-sm:w-full max-sm:pb-0">
          <h1 className="font-display text-[52px] leading-[0.95] tracking-[-0.015em] text-ink max-sm:text-[34px] max-sm:leading-[1.02]">
            {detail.title}
          </h1>

          <FactRow
            className="mt-3.5 font-mono text-[12px] text-ink-3 max-sm:mt-2.5 max-sm:text-[11px]"
            facts={facts}
          />

          {detail.genres.length > 0 && (
            <p className="mt-2 font-mono text-[10.5px] tracking-[0.11em] text-ink-3/75 uppercase">
              {detail.genres.slice(0, 4).join(" / ")}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-1 max-sm:mt-4 max-sm:gap-x-5 max-sm:gap-y-2.5">
            {loading && !tmdb ? (
              <>
                <Skeleton className="h-9 w-27 rounded-[8px]" />
                <Skeleton className="h-2.5 w-12" />
                <Skeleton className="h-2.5 w-12" />
              </>
            ) : (
              <>
                {/* The one thing here you can actually do, so it is the only filled thing. */}
                {trailer && (
                  <a href={trailer} target="_blank" rel="noreferrer" className={PRIMARY}>
                    {/* A triangle's mass sits left of its box; the half pixel puts it back. */}
                    <LuPlay
                      size={10}
                      fill="currentColor"
                      strokeWidth={0}
                      aria-hidden="true"
                      className="translate-x-[0.5px]"
                    />
                    Trailer
                  </a>
                )}

                {imdbId && (
                  <a
                    href={`https://www.imdb.com/title/${imdbId}/`}
                    target="_blank"
                    rel="noreferrer"
                    className={REF}
                  >
                    IMDb
                    <LuArrowUpRight
                      size={10}
                      strokeWidth={2.4}
                      aria-hidden="true"
                      className={ARROW}
                    />
                  </a>
                )}

                {tmdbId && (
                  <a
                    href={`https://www.themoviedb.org/movie/${tmdbId}`}
                    target="_blank"
                    rel="noreferrer"
                    className={REF}
                  >
                    TMDB
                    <LuArrowUpRight
                      size={10}
                      strokeWidth={2.4}
                      aria-hidden="true"
                      className={ARROW}
                    />
                  </a>
                )}

                {tmdb?.homepage && (
                  <a href={tmdb.homepage} target="_blank" rel="noreferrer" className={REF}>
                    Website
                    <LuArrowUpRight
                      size={10}
                      strokeWidth={2.4}
                      aria-hidden="true"
                      className={ARROW}
                    />
                  </a>
                )}
              </>
            )}

            {/* Everything you can do to the title, at the end of the row of things you
                can do — editing your take and removing it are both rare enough that
                neither earns a button of its own on the page. */}
            <div className={`ml-auto max-sm:ml-0 ${readOnly ? "hidden" : ""}`}>
              <Menu label="Title actions">
                <MenuItem icon={<LuPencil size={14} strokeWidth={2} />} onClick={onEdit}>
                  Edit your take
                </MenuItem>

                {onAddToList && (
                  <MenuItem icon={<LuListPlus size={14} strokeWidth={2} />} onClick={onAddToList}>
                    Add to a list
                  </MenuItem>
                )}

                <MenuRule />

                <MenuItem
                  danger
                  icon={<LuTrash2 size={14} strokeWidth={2} />}
                  disabled={busy}
                  onClick={onRemove}
                >
                  Remove from archive
                </MenuItem>
              </Menu>
            </div>

            {/* An imported row knows its TMDB key but nothing else — offer to go and get it. */}
            {!readOnly && !meta && detail.tmdbKey && (
              <button type="button" disabled={busy} onClick={onRefresh} className={REF}>
                <LuDownload
                  size={10}
                  strokeWidth={2.4}
                  aria-hidden="true"
                  className={`flex-none ${busy ? "animate-pulse" : ""}`}
                />
                {busy ? "fetching" : "fetch details"}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
