import { useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";

import { LuMoon, LuSun } from "react-icons/lu";

const KEY = "reelm-theme";
type Theme = "light" | "dark";

const current = (): Theme =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

/**
 * Both faces used to leave and arrive turning the same way, which reads as one icon
 * being swapped for another. Mirrored, the pair reads as a single dial: the sun sets
 * clockwise and the moon rises into its place, and the direction reverses when you
 * switch back. Neither ever goes to scale(0) — a light that shrinks to nothing pops.
 */
const icon = (shown: boolean, sun: boolean) =>
  [
    "col-start-1 row-start-1 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
    // The button's own hover tips whichever face is up, the way the wordmark's logo does.
    shown
      ? `scale-100 rotate-0 opacity-100 ${sun ? "group-hover:rotate-[18deg]" : "group-hover:-rotate-[14deg]"}`
      : `scale-75 opacity-0 ${sun ? "-rotate-90" : "rotate-90"}`,
  ].join(" ");

export default function ThemeToggle() {
  const [theme, setTheme] = useState(current);
  const dark = theme === "dark";

  const flip = (e: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = dark ? "light" : "dark";

    const apply = () => {
      document.documentElement.dataset.theme = next;
      // The browser chrome around an installed app follows the theme too.
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", next === "light" ? "#ebebe9" : "#0b0b0b");
      try {
        localStorage.setItem(KEY, next);
      } catch {
        // Storage can be unavailable; the in-memory theme still changes.
      }
      // Update React before the view transition captures its new state.
      flushSync(() => setTheme(next));
    };

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !document.startViewTransition) return apply();

    // Read synchronously; currentTarget is unavailable after this handler.
    const box = e.currentTarget.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    // The circle must reach the farthest corner to cover the viewport.
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    document.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        {
          duration: 480,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    });
  };

  return (
    <button
      type="button"
      onClick={flip}
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      title={`Switch to ${dark ? "light" : "dark"} mode`}
      // A chip, not a bare glyph: the same hairline-and-raised object the film page hangs
      // off its headings, squared off to hold one icon. The inset ring is the tab pill's
      // — a light edge along the top is what keeps a small surface from reading as a hole
      // punched in the bar it sits on.
      className="group ml-auto grid size-9 flex-none cursor-pointer place-items-center rounded-[7px] border border-line-soft bg-raised/60 text-ink-2 inset-ring-1 inset-ring-ink/6 outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-line hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] motion-reduce:transition-none sm:size-8"
    >
      <LuSun className={icon(!dark, true)} size={15} />
      <LuMoon className={icon(dark, false)} size={15} />
    </button>
  );
}
