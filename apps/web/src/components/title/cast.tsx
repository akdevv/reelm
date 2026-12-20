import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LuChevronDown, LuUsers } from "react-icons/lu";

import { CHIP_BUTTON } from "@/components/ui/chip";
import Section from "@/components/ui/section";
import { CastSkeleton } from "@/components/title/skeleton";
import { initials } from "@/lib/initials";
import { tmdbImage, type TmdbCast, type TmdbTitle } from "@/lib/tmdb";

const VISIBLE = 12;

const CAST_ICON = <LuUsers size={14} strokeWidth={2} />;

/**
 * Expanding the cast animates the container's height so the content below moves smoothly
 * instead of jumping. Done once on the container with the sheet curve.
 */
const EXPAND = { duration: 320, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const COLLAPSE = { duration: 240, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

/** A headshot, or a placeholder when TMDB has none. Hover is deliberately subtle. */
function Face({ person, reveal }: { person: TmdbCast; reveal: number | null }) {
  const src = tmdbImage(person.profile_path, "w185");
  const [failed, setFailed] = useState(false);

  return (
    <li
      style={reveal === null ? undefined : { animationDelay: `${reveal * 22}ms` }}
      className={`group/face w-27 flex-none max-sm:w-24 ${
        reveal === null ? "" : "animate-[rise_300ms_var(--ease-out)_backwards]"
      }`}
    >
      <div className="relative aspect-2/3 overflow-hidden rounded-md border border-line-soft bg-linear-to-b from-raised to-surface transition-[border-color,box-shadow] duration-200 ease-out group-hover/face:border-line group-hover/face:shadow-card">
        <span className="absolute inset-0 grid place-items-center font-display text-[22px] text-ink/22">
          {initials(person.name)}
        </span>
        {src && !failed && (
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="absolute inset-0 size-full object-cover object-top transition-transform duration-300 ease-out group-hover/face:scale-[1.035] motion-reduce:transition-none"
          />
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-md inset-ring-1 inset-ring-ink/8"
        />
      </div>

      <p className="mt-2 line-clamp-2 text-[12.5px] leading-snug font-medium text-ink-2 transition-colors duration-200 ease-out group-hover/face:text-ink">
        {person.name}
      </p>
      {person.character && (
        <p className="mt-0.5 line-clamp-2 font-mono text-[10.5px] leading-snug text-ink-3">
          {person.character}
        </p>
      )}
    </li>
  );
}

/** Billing order, twelve deep; the rest are one click away. */
export default function Cast({ tmdb, loading }: { tmdb: TmdbTitle | null; loading: boolean }) {
  const [all, setAll] = useState(false);
  const cast = tmdb?.credits?.cast ?? [];

  // The right edge fades only while there's more to scroll.
  const rail = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState(false);

  const measure = useCallback(() => {
    const el = rail.current;
    // ponytail: checks on scroll and mount only. Add a ResizeObserver if the column ever
    // resizes without a scroll.
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(measure, [measure, all, cast.length]);

  const box = useRef<HTMLDivElement>(null);
  // Read on click, before React paints. Null means not a toggle, so the first render
  // doesn't animate.
  const from = useRef<number | null>(null);
  const running = useRef<Animation | null>(null);

  const toggle = () => {
    from.current = box.current?.getBoundingClientRect().height ?? null;
    setAll((open) => !open);
  };

  useLayoutEffect(() => {
    const el = box.current;
    const start = from.current;
    from.current = null;

    if (!el || start === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const end = el.getBoundingClientRect().height;
    if (Math.abs(end - start) < 1) return;

    // Toggled mid-animation: start from the current height.
    running.current?.cancel();

    // Clip while animating; restored however it ends.
    el.style.overflow = "hidden";

    const anim = el.animate(
      [{ height: `${start}px` }, { height: `${end}px` }],
      end > start ? EXPAND : COLLAPSE,
    );
    running.current = anim;

    // Only the current run may clean up, or a cancelled one could unclip the next.
    const done = () => {
      if (running.current !== anim) return;
      running.current = null;
      el.style.overflow = "";
    };

    anim.finished.then(done, done);
  }, [all]);

  if (loading && !tmdb) {
    return (
      <Section title="Cast" icon={CAST_ICON}>
        <CastSkeleton />
      </Section>
    );
  }

  if (cast.length === 0) return null;

  const shown = all ? cast : cast.slice(0, VISIBLE);

  return (
    <Section
      title="Cast"
      icon={CAST_ICON}
      aside={
        cast.length > VISIBLE && (
          <button type="button" onClick={toggle} className={CHIP_BUTTON}>
            {all ? "Show less" : `All ${cast.length}`}
            <LuChevronDown
              size={12}
              strokeWidth={2.2}
              aria-hidden="true"
              className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${
                all ? "rotate-180" : ""
              }`}
            />
          </button>
        )
      }
    >
      {/* A rail for twelve, a grid for everyone. */}
      <div ref={box} className="relative">
        <ul
          ref={rail}
          onScroll={all ? undefined : measure}
          className={
            all
              ? "grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-x-3 gap-y-5 [&>li]:w-full"
              : "-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          }
        >
          {shown.map((person, index) => (
            <Face
              key={`${person.id}-${index}`}
              person={person}
              // Newly revealed faces rise in, staggered, capped at ten.
              reveal={all && index >= VISIBLE ? Math.min(index - VISIBLE, 10) : null}
            />
          ))}
        </ul>

        {/* Runs past the rail's bleed so the last card goes off the edge cleanly. */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 -right-1 w-20 bg-linear-to-l from-canvas via-canvas/85 to-transparent transition-opacity duration-200 ease-out max-sm:w-14 ${
            !all && more ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    </Section>
  );
}
