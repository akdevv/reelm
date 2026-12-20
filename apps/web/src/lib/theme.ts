import { useSyncExternalStore, type MouseEvent } from "react";

const KEY = "reelm-theme";
export type Theme = "light" | "dark";

const current = (): Theme =>
  document.documentElement.dataset.theme === "light" ? "light" : "dark";

const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};

/** The current theme, shared by every control that shows it. */
export const useTheme = () => useSyncExternalStore(subscribe, current);

/** Switches the theme. Given a point, the new theme grows out of it as a circle. */
export function setTheme(next: Theme, from?: { x: number; y: number }) {
  if (next === current()) return;
  const apply = () => {
    document.documentElement.dataset.theme = next;
    // The browser chrome follows the theme too.
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", next === "light" ? "#ebebe9" : "#0b0b0b");
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage can be unavailable; the theme still changes.
    }
  };

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || !from || !document.startViewTransition) return apply();

  const { x, y } = from;
  // The circle must reach the farthest corner.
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
}

/** The centre of the clicked control, for the reveal. */
export const centreOf = (e: MouseEvent<HTMLElement>) => {
  const box = e.currentTarget.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};
