import type { ItemDetail } from "@reelm/shared";
import { LuDownload } from "react-icons/lu";

import { itemFacts } from "@/components/archive/item-facts";
import Poster from "@/components/archive/poster";
import { posterUrl } from "@/lib/api";

/**
 * The modal's `Head` given room to breathe: a page has width, so the poster gets bigger,
 * the title gets bigger, and the overview stops being a four-line clamp.
 */
export default function ItemHero({
  detail,
  busy,
  onRefresh,
}: {
  detail: ItemDetail;
  busy: boolean;
  onRefresh: () => void;
}) {
  const { meta } = detail;
  const facts = itemFacts(detail);
  // The poster doubles as the room's light — TMDB gives us no backdrop to work with.
  const wash = posterUrl(meta?.posterPath ?? null, "w342");

  return (
    <div className="relative overflow-hidden">
      {wash && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-72">
          <img
            src={wash}
            alt=""
            className="size-full scale-150 object-cover opacity-40 blur-3xl saturate-150 transform-gpu"
          />
          <div className="absolute inset-0 bg-linear-to-b from-surface/50 via-surface/85 to-surface" />
        </div>
      )}

      <div className="relative flex items-start gap-6 p-6 max-sm:gap-4 max-sm:p-4.5">
        <Poster
          path={meta?.posterPath ?? null}
          title={detail.title}
          size="w342"
          monogram="text-[34px]"
          className="w-44 flex-none rounded-sm border border-line-soft shadow-card max-sm:w-26"
        />

        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[38px] leading-[1.08] tracking-tight text-ink max-sm:text-[25px]">
            {detail.title}
          </h1>
          <p className="mt-2 font-mono text-[12px] tracking-wide text-ink-3 max-sm:mt-1.5 max-sm:text-[11.5px]">
            {facts.join(" · ")}
          </p>

          {detail.genres.length > 0 && (
            <p className="mt-2.5 font-mono text-[11px] tracking-wide text-ink-2/80 uppercase">
              {detail.genres.join(" / ")}
            </p>
          )}

          {meta?.overview && (
            <p className="mt-4 max-w-prose text-[13.5px] leading-relaxed text-ink-2 max-sm:mt-3 max-sm:text-[12.5px]">
              {meta.overview}
            </p>
          )}

          {/* An imported row knows its TMDB key but nothing else — offer to go and get it. */}
          {!meta && detail.tmdbKey && (
            <button
              type="button"
              disabled={busy}
              onClick={onRefresh}
              className="mt-4 flex items-center gap-1.5 rounded-[6px] border border-line-soft px-2.5 py-1.5 font-mono text-[11px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:border-line hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50"
            >
              <LuDownload size={11} strokeWidth={2.2} aria-hidden="true" />
              {busy ? "fetching…" : "fetch details from TMDB"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
