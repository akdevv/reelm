import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LuChevronDown, LuUsers } from "react-icons/lu";

import FilmSection, { CHIP_BUTTON } from "@/components/film/film-section";
import { CastSkeleton } from "@/components/film/skeletons";
import { tmdbImage, type TmdbCast, type TmdbFilm } from "@/lib/tmdb";

const VISIBLE = 12;

const CAST_ICON = <LuUsers size={14} strokeWidth={2} />;

/**
 * Opening the cast turns one scrolling row into six stacked ones, and everything below
 * on the page moves. Left alone that is a jump-cut: the crew, the tags, the footer all
 * teleport. So the box that holds them is walked from its old height to its new one and
 * the page follows it down, which is the only reason this animates at all.
 *
 * Height is a layout property and cannot be handed to the compositor, so this is done
 * once, on a container, with the sheet curve the rest of the app uses — not with a
 * transition that could retrigger on every reflow.
 */
const EXPAND = { duration: 320, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
const COLLAPSE = { duration: 240, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();

/**
 * A headshot that admits when TMDB has none, rather than leaving a grey hole. The hover
 * is deliberately almost nothing — a face is not a button, and twelve of them lighting
 * up as the pointer crosses the rail would be twelve things happening for no reason.
 * All it does is push the frame's edge and the name one step forward.
 */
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

        {/* One pixel of light on the inside edge, the same as every panel on the page. */}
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

/** Billing order, twelve deep, with the rest one click away. */
export default function FilmCast({ film, loading }: { film: TmdbFilm | null; loading: boolean }) {
  const [all, setAll] = useState(false);
  const cast = film?.credits?.cast ?? [];

  // The rail fades at its right edge to say there is more of it, and stops saying so
  // once there isn't — a permanent fade is just a vignette, and lies at the end.
  const rail = useRef<HTMLUListElement>(null);
  const [more, setMore] = useState(false);

  const measure = useCallback(() => {
    const el = rail.current;
    // ponytail: scroll and mount only. A ResizeObserver here if the column ever
    // resizes without a scroll — today it can't without the page reflowing anyway.
    if (el) setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
  }, []);

  useEffect(measure, [measure, all, cast.length]);

  const box = useRef<HTMLDivElement>(null);
  // Read on the click, before React paints the other state. Null means "not a toggle" —
  // the first render must not animate from nothing to something.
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

    // Toggled again mid-flight: the height read above is wherever the box had got to, so
    // the new run picks it up from there rather than snapping back to open or shut.
    running.current?.cancel();

    // Clipped while it moves, so the rows it hasn't made room for yet don't spill over
    // the crew below; both are put back however the animation ends.
    el.style.overflow = "hidden";

    const anim = el.animate(
      [{ height: `${start}px` }, { height: `${end}px` }],
      end > start ? EXPAND : COLLAPSE,
    );
    running.current = anim;

    // Only the run that is still current may clean up — a cancelled one rejecting late
    // would otherwise unclip the box while its replacement is still moving.
    const done = () => {
      if (running.current !== anim) return;
      running.current = null;
      el.style.overflow = "";
    };

    anim.finished.then(done, done);
  }, [all]);

  if (loading && !film) {
    return (
      <FilmSection title="Cast" icon={CAST_ICON}>
        <CastSkeleton />
      </FilmSection>
    );
  }

  if (cast.length === 0) return null;

  const shown = all ? cast : cast.slice(0, VISIBLE);

  return (
    <FilmSection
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
      {/* A rail while it is twelve, a grid once it is everyone — scrolling 60 faces is worse. */}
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
              // The twelve that were already there stay put; the ones the click revealed
              // come up under the box as it opens, a beat apart, and stop after ten so a
              // sixty-name cast doesn't turn into a queue.
              reveal={all && index >= VISIBLE ? Math.min(index - VISIBLE, 10) : null}
            />
          ))}
        </ul>

        {/* Reaches past the rail's own bleed so the last card runs cleanly off the edge
            instead of stopping dead against the column. */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 -right-1 w-20 bg-linear-to-l from-canvas via-canvas/85 to-transparent transition-opacity duration-200 ease-out max-sm:w-14 ${
            !all && more ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    </FilmSection>
  );
}
