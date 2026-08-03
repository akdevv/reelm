import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

/** How much of each end dissolves once there is something past it. */
const FADE = "72px";

/**
 * A horizontal shelf that says where its ends are.
 *
 * A row that simply runs off the edge of the page leaves you guessing whether it is a
 * scroller or a clipped layout bug. A fade answers that — but only while there is more
 * to see: a permanent one is a vignette, and it lies at the end of the run.
 *
 * The fade is a mask on the content, not a canvas-coloured gradient painted over it. An
 * overlay only works while it exactly matches what is behind it, and it bands wherever
 * its midpoint lands; a mask dissolves the posters themselves, so the edge is clean at
 * any depth, over any background, in either theme.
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

  // Content arriving and the column resizing both change the answer, and neither is a
  // scroll — the observer catches what the scroll handler cannot.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [measure, children]);

  // Only the ends that have something past them are cut, so the first and last card sit
  // flush against the column until you actually scroll away from them.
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
