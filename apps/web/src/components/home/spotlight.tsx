import type { ItemRow } from "@reelm/shared";
import { useState } from "react";
import { Link } from "react-router";
import { LuArrowRight, LuShuffle } from "react-icons/lu";

import { runtime } from "@/lib/item";
import { itemPath } from "@/lib/paths";
import Poster from "@/components/common/poster";
import PosterWash from "@/components/common/poster-wash";
import { Button } from "@/components/ui/button";

/**
 * The watchlist exists because you could not decide, and a grid of forty posters is not
 * a decision — it is the same problem laid out flat. So the page picks one for you.
 *
 * Shuffling rather than choosing is the honest mechanic: nothing here knows what you are
 * in the mood for, and pretending to would be worse than admitting the toss of a coin.
 */
/** A fresh pick, or nothing to pick from. */
const roll = (length: number) => (length ? Math.floor(Math.random() * length) : 0);

export default function Spotlight({ items }: { items: ItemRow[] }) {
  const [index, setIndex] = useState(() => roll(items.length));

  // A new pick every visit; the archive changing under it should not strand the index.
  // Adjusted during render rather than in an effect: an effect renders the stale pick
  // first and then replaces it, which is a visible flick of the wrong poster.
  const [length, setLength] = useState(items.length);
  if (length !== items.length) {
    setLength(items.length);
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

  const facts = [
    pick.year ? String(pick.year) : null,
    pick.type === "show" ? "Series" : "Film",
    pick.type === "show" && pick.seasons
      ? `${pick.seasons} season${pick.seasons === 1 ? "" : "s"}`
      : pick.runtime
        ? runtime(pick.runtime)
        : null,
  ].filter(Boolean);

  return (
    <div className="relative overflow-hidden rounded-md border border-line bg-surface/50 shadow-frame inset-ring-1 inset-ring-ink/5 light:inset-ring-0">
      <PosterWash path={pick.posterPath} className="h-full" />

      <div className="relative flex items-stretch gap-5 p-4 max-sm:gap-4">
        <Poster
          path={pick.posterPath}
          title={pick.title}
          size="w342"
          monogram="text-[20px]"
          className="w-28 flex-none rounded-sm shadow-card ring-1 ring-ink/10 max-sm:w-22"
        />

        {/* The label that used to sit up here said the card was a random pick, which
            the shuffle button beside the title already says — and says while doing it. */}
        <div className="flex min-w-0 flex-1 flex-col justify-center [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:[text-shadow:none]">
          <h3 className="truncate font-display text-[27px] leading-[1.1] tracking-[-0.015em] text-ink max-sm:text-[22px]">
            {pick.title}
          </h3>

          {/* Year in ink, the rest behind it: on a card about one title the year is the
              fact you actually place it by, and a row of identical grey read as a label
              nobody wrote. Wider spacing, and the divider is the quietest thing on it. */}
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
          <div className="mt-4 flex flex-wrap items-center gap-2">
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
    </div>
  );
}
