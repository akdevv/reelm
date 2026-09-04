import { useEffect, useRef, type ReactNode } from "react";

/**
 * The surface a popover paints on. One string, because a menu and a filter sheet are the
 * same object hanging off different triggers — they were two copies that had already
 * drifted by a padding value.
 */
const PANEL =
  "absolute top-[calc(100%+6px)] z-30 hidden scale-95 rounded-md border border-line bg-surface shadow-card inset-ring-1 inset-ring-ink/5 opacity-0 transition-[opacity,scale,display] duration-150 ease-out transition-discrete group-open:block group-open:scale-100 group-open:opacity-100 starting:group-open:scale-95 starting:group-open:opacity-0";

/**
 * Closes on a click anywhere else and on Escape, which `<details>` does not do for you —
 * and Escape puts focus back on the trigger, so the keyboard does not end up nowhere.
 */
function useDismiss() {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onPointerDown = (event: Event) => {
      const menu = ref.current;
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !ref.current?.open) return;
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return ref;
}

/**
 * A panel hung off a trigger, on `<details>` rather than state — it opens without
 * JavaScript, and the browser handles the toggling that a hand-rolled popover always gets
 * slightly wrong.
 *
 * Choosing something closes it: every action inside one either navigates or opens
 * something else, and a popover left standing behind the dialog it just opened is one
 * that did not believe it was chosen.
 */
export default function Popover({
  label,
  trigger,
  triggerClassName,
  align = "right",
  className = "",
  children,
}: {
  /** Names the trigger for a screen reader, where the trigger is only a glyph. */
  label?: string;
  trigger: ReactNode;
  triggerClassName: string;
  align?: "left" | "right";
  /** Width and padding of the panel — every popover wants its own. */
  className?: string;
  children: ReactNode;
}) {
  const ref = useDismiss();

  return (
    <details ref={ref} className="group relative flex-none">
      <summary
        aria-label={label}
        className={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${triggerClassName}`}
      >
        {trigger}
      </summary>

      <div
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button, a") && ref.current) {
            ref.current.open = false;
          }
        }}
        className={`${PANEL} ${className} ${
          align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left"
        }`}
      >
        {children}
      </div>
    </details>
  );
}
