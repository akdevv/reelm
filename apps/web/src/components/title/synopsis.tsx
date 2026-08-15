import type { ItemDetail } from "@reelm/shared";
import { LuAlignLeft } from "react-icons/lu";

import { Chip } from "@/components/ui/chip";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import type { TmdbTitle } from "@/lib/tmdb";

/** The tagline, the synopsis, and the words TMDB files it under. */
export default function Synopsis({
  detail,
  tmdb,
  loading,
}: {
  detail: ItemDetail;
  tmdb: TmdbTitle | null;
  loading: boolean;
}) {
  const overview = detail.meta?.overview ?? tmdb?.overview ?? null;
  const tagline = tmdb?.tagline?.trim() || null;
  const keywords = detail.keywords.slice(0, 12);

  if (!overview && !tagline && keywords.length === 0 && !loading) return null;

  return (
    <Section title="Synopsis" icon={<LuAlignLeft size={14} strokeWidth={2} />}>
      {tagline ? (
        <p className="font-display text-[22px] leading-snug text-accent-text max-sm:text-[19px]">
          “{tagline}”
        </p>
      ) : (
        loading && !tmdb && <Skeleton className="h-5 w-2/3" />
      )}

      {overview && (
        <p
          className={`max-w-prose text-[14px] leading-relaxed text-ink-2 max-sm:text-[13px] ${
            tagline || (loading && !tmdb) ? "mt-4" : ""
          }`}
        >
          {overview}
        </p>
      )}

      {keywords.length > 0 && (
        <p className="mt-5 flex flex-wrap gap-1.5">
          {keywords.map((keyword) => (
            // Same object as the chips on your take: one height, one radius, one weight.
            <Chip key={keyword} tone="muted" size="sm">
              {keyword}
            </Chip>
          ))}
        </p>
      )}
    </Section>
  );
}
