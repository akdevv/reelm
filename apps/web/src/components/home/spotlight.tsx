import type { ItemRow } from "@reelm/shared";
import { useState } from "react";
import { Link } from "react-router";
import { LuArrowRight, LuChevronRight, LuShuffle } from "react-icons/lu";

import { runtime } from "@/lib/item";
import { itemPath } from "@/lib/paths";
import Poster from "@/components/common/poster";
import PosterWash from "@/components/common/poster-wash";
import { Button } from "@/components/ui/button";

/** A fresh pick, or nothing to pick from. */
const roll = (length: number) => (length ? Math.floor(Math.random() * length) : 0);

/** How long it runs, or how much of it there is. Films and shows answer differently. */
const length = (item: ItemRow) =>
  item.type === "show"
    ? item.seasons
      ? `${item.seasons} season${item.seasons === 1 ? "" : "s"}`
      : null
    : item.runtime
      ? runtime(item.runtime)
      : null;

/**
 * The watchlist exists because you could not decide, and a grid of forty posters is not
 * a decision — it is the same problem laid out flat. So the page picks one for you.
 *
 * Shuffling rather than choosing is the honest mechanic: nothing here knows what you are
 * in the mood for, and pretending to would be worse than admitting the toss of a coin.
 *
 * Two columns, because one was leaving half a very wide card empty: the pick on the left,
 * and what else is queued on the right, named rather than shown as bare posters — four
 * titles you can read beat eight thumbnails you have to hover.
 */
export default function Spotlight({ items }: { items: ItemRow[] }) {
  const [index, setIndex] = useState(() => roll(items.length));

  // A new pick every visit; the archive changing under it should not strand the index.
  // Adjusted during render rather than in an effect: an effect renders the stale pick
  // first and then replaces it, which is a visible flick of the wrong poster.
  const [seen, setSeen] = useState(items.length);
  if (seen !== items.length) {
    setSeen(items.length);
    setIndex(roll(items.length));
  }

  if (items.length === 0) return null;

  const pick = items[index % items.length];

  const shuffle = () => {
    if (items.length < 2) return;
    // Never land on the one already showing — a shuffle that does nothing reads as broken.
    let next = index;
    while (next === index) next = Math.floor(Math.random() * items.length);
    setIndex(next);
  };

  // What else is queued, minus the one already on the card.
  const rest = items.filter((item) => item.id !== pick.id).slice(0, 4);

  const facts = [
    pick.year ? String(pick.year) : null,
    pick.type === "show" ? "Series" : "Film",
    length(pick),
  ].filter(Boolean);

  return (
    <div className="relative isolate overflow-hidden rounded-md border border-line bg-surface/50 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.85)] inset-ring-1 inset-ring-ink/5 light:shadow-frame light:inset-ring-0">
      <PosterWash path={pick.posterPath} className="h-full" />

      {/* The art keeps the right of the card; the copy gets a side dark enough to read
          on. One gradient does what a flat panel behind the text would do, without
          drawing a second box inside the first. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-r from-canvas/90 from-15% via-canvas/45 via-60% to-transparent light:from-canvas/85 light:via-canvas/55"
      />
      {/* The lit top edge every physical card has. */}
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
            className="w-40 flex-none rounded-sm shadow-card ring-1 ring-ink/12 transition-transform duration-300 ease-soft group-hover/card:scale-[1.015] motion-reduce:transition-none max-sm:w-26"
          />

          {/* The label that used to sit up here said the card was a random pick, which
              the shuffle button beside the title already says — and says while doing it. */}
          <div className="flex min-w-0 flex-1 flex-col justify-center [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:text-shadow-none">
            <h3 className="truncate font-display text-[38px] leading-[1.05] tracking-[-0.02em] text-ink max-sm:text-[24px]">
              {pick.title}
              <span className="text-accent-text">.</span>
            </h3>

            {/* Year in ink, the rest behind it: on a card about one title the year is the
                fact you actually place it by, and a row of identical grey read as a label
                nobody wrote. */}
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

            {/* Two buttons of one height and one family — the chip that used to sit here
                was a third kind of control beside a filled one, at a different size. */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <Button size="sm" asChild>
                <Link to={itemPath(pick)}>
                  Open
                  <LuArrowRight size={13} aria-hidden="true" />
                </Link>
              </Button>

              {items.length > 1 && (
                <Button variant="outline" size="sm" onClick={shuffle}>
                  <LuShuffle size={13} strokeWidth={2.2} aria-hidden="true" />
                  Something else
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* The rest of the queue. It used to be a rail under this card showing the same
            titles again, and then a row of thumbnails in the corner of a card that was
            half empty. Named and ruled off, it holds up its own side. */}
        {rest.length > 0 && (
          <div className="flex flex-col justify-center lg:w-[40%] lg:max-w-125 lg:border-l lg:border-line-soft/70 lg:pl-6 max-lg:border-t max-lg:border-line-soft/70 max-lg:pt-4">
            <p className="mb-1.5 font-mono text-[11px] text-ink-3">Also waiting</p>

            <ul>
              {rest.map((item) => (
                <li key={item.id}>
                  <Link
                    to={itemPath(item)}
                    className="group/peek -mx-2 flex items-center gap-3 rounded-sm border-b border-line-soft/50 px-2 py-2 outline-none transition-colors duration-150 ease-out last:border-b-0 hover:bg-ink/6 focus-visible:bg-ink/6"
                  >
                    <Poster
                      path={item.posterPath}
                      title={item.title}
                      size="w185"
                      monogram="text-[9px]"
                      className="w-7 flex-none rounded-[4px] ring-1 ring-ink/10"
                    />

                    <span className="min-w-0 flex-1 truncate text-[13px] text-ink-2 transition-colors duration-150 ease-out group-hover/peek:text-ink">
                      {item.title}
                    </span>

                    <span className="flex-none font-mono text-[11px] text-ink-3 tabular-nums">
                      {length(item) ?? item.year ?? ""}
                    </span>

                    <LuChevronRight
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                      className="-mr-1 flex-none text-ink-3/50 opacity-0 transition-opacity duration-150 ease-out group-hover/peek:opacity-100 motion-reduce:transition-none"
                    />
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
