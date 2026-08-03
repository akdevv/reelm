import type { ItemDetail } from "@reelm/shared";
import { LuAlignLeft } from "react-icons/lu";

import FilmSection from "@/components/film/film-section";
import { Bone } from "@/components/film/skeletons";
import type { TmdbFilm } from "@/lib/tmdb";

/** The tagline, the synopsis, and the words TMDB files it under. */
export default function FilmOverview({
  detail,
  film,
  loading,
}: {
  detail: ItemDetail;
  film: TmdbFilm | null;
  loading: boolean;
}) {
  const overview = detail.meta?.overview ?? film?.overview ?? null;
  const tagline = film?.tagline?.trim() || null;
  const keywords = detail.keywords.slice(0, 12);

  if (!overview && !tagline && keywords.length === 0 && !loading) return null;

  return (
    <FilmSection title="Synopsis" icon={<LuAlignLeft size={14} strokeWidth={2} />}>
      {tagline ? (
        <p className="font-display text-[22px] leading-snug text-accent-text max-sm:text-[19px]">
          “{tagline}”
        </p>
      ) : (
        loading && !film && <Bone className="h-5 w-2/3" />
      )}

      {overview && (
        <p
          className={`max-w-prose text-[14px] leading-relaxed text-ink-2 max-sm:text-[13px] ${
            tagline || (loading && !film) ? "mt-4" : ""
          }`}
        >
          {overview}
        </p>
      )}

      {keywords.length > 0 && (
        <p className="mt-5 flex flex-wrap gap-1.5">
          {keywords.map((keyword) => (
            // Same object as the chips on your take: one height, one radius, one weight.
            <span
              key={keyword}
              className="inline-flex h-6.5 items-center rounded-[5px] border border-line-soft bg-raised px-2.5 font-mono text-[11px] whitespace-nowrap text-ink-3"
            >
              {keyword}
            </span>
          ))}
        </p>
      )}
    </FilmSection>
  );
}
