import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** How much of each end fades once there's more to scroll to. */
const FADE = "72px";

/**
 * A horizontal shelf whose ends fade only while there's more past them. A mask, not an
 * overlay, so it works on any background.
 */
export default function ScrollRail({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft > 1,
      end: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  }, []);

  // Content loading and resizes change this too, not just scrolling.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [measure, children]);

  const mask = `linear-gradient(to right, ${[
    edges.start ? `transparent 0, black ${FADE}` : "black 0",
    edges.end ? `black calc(100% - ${FADE}), transparent 100%` : "black 100%",
  ].join(", ")})`;

  return (
    <ul
      ref={rail}
      onScroll={measure}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
      className="-mx-1 flex gap-4 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [transition:mask-image_200ms_var(--ease-out)] [&::-webkit-scrollbar]:hidden"
    >
      {children}
    </ul>
  );
}
