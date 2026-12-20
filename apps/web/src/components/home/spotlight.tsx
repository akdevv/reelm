import type { ItemRow } from "@reelm/shared";
import { useState } from "react";
import { Link } from "react-router";
import { LuArrowRight, LuShuffle } from "react-icons/lu";

import { runtime } from "@/lib/item";
import { meshOf, usePalette } from "@/lib/palette";
import { itemPath } from "@/lib/paths";
import Marquee from "@/components/common/marquee";
import Poster from "@/components/common/poster";
import { Button } from "@/components/ui/button";

const roll = (length: number) => (length ? Math.floor(Math.random() * length) : 0);

/** Runtime for films, season count for shows. */
const length = (item: ItemRow) =>
  item.type === "show"
    ? item.seasons
      ? `${item.seasons} season${item.seasons === 1 ? "" : "s"}`
      : null
    : item.runtime
      ? runtime(item.runtime)
      : null;

/**
 * Up next: one random pick from the watchlist with a shuffle, and the rest of the queue
 * beside it.
 */
export default function Spotlight({ items }: { items: ItemRow[] }) {
  const [index, setIndex] = useState(() => roll(items.length));

  // New pick when the list size changes. Set during render, not in an effect, to avoid
  // flashing the old pick.
  const [seen, setSeen] = useState(items.length);
  if (seen !== items.length) {
    setSeen(items.length);
    setIndex(roll(items.length));
  }

  const pick = items.length ? items[index % items.length] : null;
  const colors = usePalette(pick?.posterPath ?? null);

  if (!pick) return null;

  const shuffle = () => {
    if (items.length < 2) return;
    // Never land on the one already showing.
    let next = index;
    while (next === index) next = Math.floor(Math.random() * items.length);
    setIndex(next);
  };

  const rest = items.filter((item) => item.id !== pick.id).slice(0, 4);

  const facts = [
    pick.year ? String(pick.year) : null,
    pick.type === "show" ? "Series" : "Film",
    length(pick),
  ].filter(Boolean);

  return (
    <div className="relative isolate overflow-hidden rounded-md border border-line bg-surface/50 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.85)] inset-ring-1 inset-ring-ink/5 light:shadow-frame light:inset-ring-0">
      {/* Soft glows from the pick's poster colours, over grain. Keyed to cross-fade on
         shuffle. */}
      {colors && (
        <div
          key={pick.id}
          aria-hidden="true"
          style={{ background: meshOf(colors) }}
          className="absolute inset-0 animate-[fade-in_500ms_var(--ease-out)] opacity-55 light:opacity-25"
        />
      )}
      <div aria-hidden="true" className="grain absolute inset-0 opacity-[0.09] mix-blend-overlay" />
      {/* Darker under the text so it reads on any poster. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-r from-canvas/65 via-canvas/35 via-45% to-canvas/75 max-lg:bg-linear-to-b max-lg:from-canvas/30 max-lg:via-canvas/40 max-lg:to-canvas/75 light:from-canvas/70 light:via-canvas/50 light:to-canvas/80"
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-ink/12 light:bg-ink/6" />

      <div className="group/card relative flex items-stretch gap-6 p-6 max-sm:p-4 max-lg:flex-col max-sm:gap-4">
        <div
          key={pick.id}
          className="flex min-w-0 flex-1 animate-[rise_320ms_var(--ease-out)] items-stretch gap-5 max-sm:gap-4"
        >
          <Poster
            path={pick.posterPath}
            title={pick.title}
            size="w342"
            monogram="text-[22px]"
            className="w-40 flex-none rounded-sm shadow-card ring-1 ring-ink/12 transition-transform duration-300 ease-soft group-hover/card:scale-[1.015] motion-reduce:transition-none max-sm:w-24"
          />

          <div className="flex min-w-0 flex-1 flex-col justify-center max-sm:justify-start max-sm:py-0.5 [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:text-shadow-none">
            <h3 className="truncate font-display text-[38px] leading-[1.05] tracking-[-0.02em] text-ink max-sm:line-clamp-2 max-sm:text-[24px] max-sm:whitespace-normal">
              {pick.title}
              <span className="text-accent-text">.</span>
            </h3>

            <p className="mt-2 flex flex-wrap items-center gap-x-2.5 font-mono text-[11.5px] text-ink-3 max-sm:text-[11px]">
              {facts.map((fact, position) => (
                <span key={position} className="flex items-center gap-2.5">
                  {position > 0 && (
                    <span aria-hidden="true" className="text-ink-3/30">
                      ·
                    </span>
                  )}
                  <span className={position === 0 ? "tabular-nums text-ink-2" : undefined}>
                    {fact}
                  </span>
                </span>
              ))}
            </p>

            <div className="mt-5 flex items-center gap-2 max-sm:mt-auto max-sm:pt-3">
              <Button size="sm" asChild className="max-sm:flex-1">
                <Link to={itemPath(pick)}>
                  Open
                  <LuArrowRight size={13} aria-hidden="true" />
                </Link>
              </Button>

              {items.length > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={shuffle}
                  aria-label="Something else"
                  title="Something else"
                  className="max-sm:w-9 max-sm:px-0"
                >
                  <LuShuffle size={13} strokeWidth={2.2} aria-hidden="true" />
                  <span className="max-sm:hidden">Something else</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {rest.length > 0 && (
          <div className="flex flex-col justify-center lg:w-[50%] lg:max-w-160 lg:border-l lg:border-line-soft/70 lg:pl-6 max-lg:border-t max-lg:border-line-soft/70 max-lg:pt-4">
            <p className="mb-2 font-mono text-[11px] text-ink-3">Also waiting</p>

            <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
              {rest.map((item) => (
                <li key={item.id} className="min-w-0">
                  <Link
                    to={itemPath(item)}
                    className="group/peek -mx-2 flex items-center gap-3 rounded-sm px-2 py-2 outline-none transition-colors duration-150 ease-out hover:bg-ink/6 focus-visible:bg-ink/6"
                  >
                    <Poster
                      path={item.posterPath}
                      title={item.title}
                      size="w185"
                      monogram="text-[11px]"
                      className="w-11 flex-none rounded-[5px] ring-1 ring-ink/10"
                    />

                    <span className="min-w-0 flex-1">
                      <Marquee className="text-[13.5px] text-ink-2 transition-colors duration-150 ease-out group-hover/peek:text-ink">
                        {item.title}
                      </Marquee>
                      <span className="mt-1 block truncate font-mono text-[11px] text-ink-3 tabular-nums">
                        {[item.year, length(item)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
