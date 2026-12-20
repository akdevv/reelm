import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Pixels per second. */
const SPEED = 28;
/** Space between the text and its repeat. */
const GAP = 40;

/** One line of text that scrolls in a loop, only when it overflows. The edges fade. */
export default function Marquee({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const outer = box.current;
    const inner = text.current;
    if (!outer || !inner) return;
    const measure = () =>
      setWidth(inner.offsetWidth > outer.clientWidth + 1 ? inner.offsetWidth : 0);
    measure();
    // Fonts loading change the text width without resizing the box.
    void document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [children]);

  const moving = width > 0;

  return (
    <span
      ref={box}
      className={`block overflow-hidden whitespace-nowrap ${moving ? "[mask-image:linear-gradient(to_right,transparent,black_16px,black_calc(100%-16px),transparent)]" : ""} ${className}`}
    >
      <span
        className={
          moving
            ? "flex w-max animate-[marquee_linear_infinite] motion-reduce:animate-none"
            : "flex w-max"
        }
        style={moving ? { animationDuration: `${(width + GAP) / SPEED}s` } : undefined}
      >
        <span ref={text} className="shrink-0">
          {children}
        </span>
        {moving && (
          <span aria-hidden="true" className="flex shrink-0">
            <span style={{ width: GAP }} />
            {children}
            <span style={{ width: GAP }} />
          </span>
        )}
      </span>
    </span>
  );
}
