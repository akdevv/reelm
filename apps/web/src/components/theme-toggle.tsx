import { useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";

import { LuMoon, LuSun } from "react-icons/lu";

const KEY = "reelm-theme";
type Theme = "light" | "dark";

const current = (): Theme =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

const icon = (shown: boolean) =>
  [
    "col-start-1 row-start-1 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none",
    shown ? "scale-100 rotate-0 opacity-100" : "scale-75 -rotate-90 opacity-0",
  ].join(" ");

export default function ThemeToggle() {
  const [theme, setTheme] = useState(current);
  const dark = theme === "dark";

  const flip = (e: MouseEvent<HTMLButtonElement>) => {
    const next: Theme = dark ? "light" : "dark";

    const apply = () => {
      document.documentElement.dataset.theme = next;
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
      className="-mr-1.5 ml-auto grid size-9 flex-none place-items-center rounded-sm sm:-mr-2 sm:size-8 text-ink-2 outline-none transition-[color,background-color,transform] duration-150 ease-out hover:bg-raised/60 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.92] motion-reduce:transition-none"
    >
      <LuSun className={icon(!dark)} size={15} />
      <LuMoon className={icon(dark)} size={15} />
    </button>
  );
}
