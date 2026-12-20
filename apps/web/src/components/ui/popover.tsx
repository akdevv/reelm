import { useEffect, useRef, type ReactNode } from "react";

/** The surface popovers draw on, shared by menus and filter sheets. */
const PANEL =
  "absolute top-[calc(100%+6px)] z-30 hidden scale-95 rounded-md border border-line bg-surface shadow-card inset-ring-1 inset-ring-ink/5 opacity-0 transition-[opacity,scale,display] duration-150 ease-out transition-discrete group-open:block group-open:scale-100 group-open:opacity-100 starting:group-open:scale-95 starting:group-open:opacity-0";

/**
 * Closes on outside click and Escape (which `<details>` doesn't), and Escape returns
 * focus to the trigger.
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

/** A panel on a trigger, built on `<details>`. Choosing anything inside closes it. */
export default function Popover({
  label,
  trigger,
  triggerClassName,
  align = "right",
  className = "",
  children,
}: {
  /** Accessible name, for icon-only triggers. */
  label?: string;
  trigger: ReactNode;
  triggerClassName: string;
  align?: "left" | "right";
  /** Width and padding of the panel. */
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
