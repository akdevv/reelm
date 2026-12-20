import type { ItemDetail } from "@reelm/shared";
import {
  LuArrowLeft,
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
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { usePhone } from "@/lib/use-phone";
import Skeleton from "@/components/ui/skeleton";
import Menu, { MenuItem, MenuRule } from "@/components/ui/menu";
import { posterUrl } from "@/lib/api";
import { backdropSrcSet, tmdbImage, trailerUrl, type TmdbTitle } from "@/lib/tmdb";

export default function TitleHero({
  detail,
  tmdb,
  loading,
  busy,
  onBack,
  onRefresh,
  onEdit,
  onAddToList,
  onRemove,
  readOnly = false,
}: {
  detail: ItemDetail;
  tmdb: TmdbTitle | null;
  /** TMDB is still loading; the archive's own facts are already shown. */
  loading: boolean;
  busy: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onEdit: () => void;
  /** Absent for manual entries: lists are keyed by tmdbKey. */
  onAddToList?: () => void;
  onRemove: () => void;
  /** A friend's title: read-only. */
  readOnly?: boolean;
}) {
  const { meta } = detail;
  const backdrop = tmdbImage(tmdb?.backdrop_path, "w1280");
  const wash = posterUrl(meta?.posterPath ?? null, "w342");
  // Backdrop if TMDB has one, else the poster blurred, else nothing (and the layout
  // collapses).
  const art = backdrop ?? wash;

  const phone = usePhone();
  const trailer = trailerUrl(tmdb);
  const imdbId = meta?.imdbId ?? tmdb?.imdb_id ?? tmdb?.external_ids?.imdb_id;
  const tmdbId = detail.tmdbKey?.split(":")[1];
  const references = [
    { label: "IMDb", href: imdbId && `https://www.imdb.com/title/${imdbId}/` },
    { label: "TMDB", href: tmdbId && `https://www.themoviedb.org/movie/${tmdbId}` },
    { label: "Website", href: tmdb?.homepage },
  ];
  // A show has no runtime, only an episode length.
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

  const actions = !readOnly && (
    <Menu label="Title actions" triggerClassName="size-9">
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
  );

  return (
    <header className="relative -mt-5 sm:-mt-12">
      {art && (
        <div
          aria-hidden="true"
          // Full bleed, up behind the navbar (80px of padding and bar). On phones it ends
          // where the poster does.
          className="pointer-events-none absolute -top-20 left-1/2 h-[600px] w-screen -translate-x-1/2 overflow-hidden max-sm:h-[430px]"
        >
          <img
            src={art}
            srcSet={backdrop ? backdropSrcSet(tmdb?.backdrop_path) : undefined}
            sizes="100vw"
            alt=""
            fetchPriority="high"
            // Light theme: a touch of contrast so the image doesn't wash out under the
            // pale scrims.
            className={`size-full object-cover object-top [mask-image:linear-gradient(to_bottom,black_0%,black_42%,transparent_96%)] light:[mask-image:linear-gradient(to_bottom,black_0%,black_52%,transparent_97%)] light:contrast-[1.08] light:saturate-[1.06] ${
              backdrop ? "" : "scale-150 opacity-45 blur-3xl saturate-150 transform-gpu"
            }`}
          />

          {/* Blur only the lower half, behind the text; the top stays sharp. */}
          <div className="absolute inset-0 backdrop-blur-2xl [mask-image:radial-gradient(ellipse_42%_34%_at_22%_72%,black_0%,black_46%,transparent_86%)]" />

          <div className="absolute inset-0 bg-linear-to-t from-canvas via-canvas/50 to-canvas/5 light:via-canvas/26 light:to-transparent" />
          {/* Desktop only: a faint scrim under the left edge, where the text sits on the
             image. */}
          <div className="absolute inset-0 hidden bg-linear-to-r from-canvas/90 via-canvas/30 to-transparent sm:block light:from-canvas/45 light:via-canvas/4" />
        </div>
      )}

      <div className="relative z-10 flex items-center justify-between pt-3 sm:hidden">
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Back"
          onClick={onBack}
          className="bg-surface"
        >
          <LuArrowLeft size={17} aria-hidden="true" />
        </Button>
        {phone && actions}
      </div>

      <div
        className={cn(
          "relative flex items-end gap-7 max-sm:flex-col max-sm:items-start max-sm:gap-4",
          art ? "pt-16 sm:pt-39" : "pt-5",
        )}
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

          <div className="mt-4 flex flex-wrap gap-2 empty:hidden sm:mt-5">
            {loading && !tmdb ? (
              <>
                <Skeleton className="h-9 w-27 rounded-sm max-sm:w-full" />
                <Skeleton className="h-9 w-22 rounded-sm max-sm:flex-1" />
                <Skeleton className="h-9 w-22 rounded-sm max-sm:flex-1" />
              </>
            ) : (
              <>
                {trailer && (
                  <Button asChild variant="inverse" size="sm" className="max-sm:w-full">
                    <a href={trailer} target="_blank" rel="noreferrer">
                      <LuPlay size={13} fill="currentColor" aria-hidden="true" />
                      Trailer
                    </a>
                  </Button>
                )}
                {references.map(({ label, href }) =>
                  href ? (
                    <Button
                      key={label}
                      asChild
                      variant="outline"
                      size="sm"
                      className="max-sm:flex-1 max-sm:gap-1 max-sm:px-1"
                    >
                      <a href={href} target="_blank" rel="noreferrer">
                        {label}
                        <LuArrowUpRight size={13} aria-hidden="true" className="text-ink-3" />
                      </a>
                    </Button>
                  ) : null,
                )}
              </>
            )}
            {!readOnly && !meta && detail.tmdbKey && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={onRefresh}
                className="max-sm:w-full"
              >
                <LuDownload size={14} aria-hidden="true" className={cn(busy && "animate-pulse")} />
                {busy ? "fetching" : "fetch details"}
              </Button>
            )}
            {!phone && actions}
          </div>
        </div>
      </div>
    </header>
  );
}
