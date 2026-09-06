import { useEffect, useRef, type ReactNode } from "react";

/** Anything nearer than this to the fold is treated as already on screen. */
const NEAR = 0.9;

/**
 * Content that arrives as you reach it.
 *
 * Visible by default and hidden only once JS has confirmed two things: that the browser
 * has an observer to un-hide it with, and that the block is below the fold anyway. A
 * reveal that starts hidden is one failed callback away from a blank page, and it hides
 * the page from anything that renders without scrolling.
 *
 * The class swap is done on the node rather than through state: there is one transition
 * per block, it happens once, and React has nothing to re-render when it does.
 */
export default function Reveal({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  /** So a section wrapped in a reveal can still be the target of an anchor. */
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    // Already in frame when the page loaded: it has nothing to arrive from.
    if (el.getBoundingClientRect().top < window.innerHeight * NEAR) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    el.classList.add("opacity-0");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.remove("opacity-0");
        el.classList.add("animate-[rise_620ms_var(--ease-out)_backwards]");
        observer.disconnect();
      },
      // Fires a little before the block is fully in frame, so it has settled by the time
      // it is worth reading.
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} id={id} className={className}>
      {children}
    </div>
  );
}
