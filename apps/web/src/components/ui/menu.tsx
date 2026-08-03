import { useEffect, useRef, type ReactNode } from "react";
import { LuEllipsisVertical } from "react-icons/lu";

/** One row in a menu. Danger items are the only ones that carry colour. */
export const MENU_ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-2 text-[13px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:bg-raised hover:text-ink focus-visible:bg-raised focus-visible:text-ink disabled:pointer-events-none disabled:opacity-50";

export const MENU_DANGER =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-2 text-[13px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:bg-danger/10 hover:text-danger focus-visible:bg-danger/10 focus-visible:text-danger disabled:pointer-events-none disabled:opacity-50";

const PANEL =
  "absolute top-[calc(100%+6px)] z-30 hidden scale-95 rounded-md border border-line bg-surface p-1.5 shadow-card inset-ring-1 inset-ring-ink/5 opacity-0 transition-[opacity,scale,display] duration-150 ease-out transition-discrete group-open:block group-open:scale-100 group-open:opacity-100 starting:group-open:scale-95 starting:group-open:opacity-0";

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
 * The overflow menu, on `<details>` rather than state — it opens without JavaScript, and
 * the browser handles the toggling that a hand-rolled popover always gets slightly wrong.
 *
 * What goes in one: the things you do to the page you are on, but rarely. A button that
 * earns its own place on screen should have one; everything else belongs here.
 */
export default function Menu({
  label,
  children,
  align = "right",
  className = "w-52",
}: {
  label: string;
  children: ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  const ref = useDismiss();
  const close = () => {
    if (ref.current) ref.current.open = false;
  };

  return (
    <details ref={ref} className="group relative flex-none">
      <summary
        aria-label={label}
        className="grid size-8 cursor-pointer list-none place-items-center rounded-[7px] border border-line-soft bg-surface text-ink-2 outline-none transition-[color,border-color,background-color,transform] duration-150 ease-out group-open:border-line group-open:bg-raised group-open:text-ink hover:border-line hover:bg-raised/50 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96] [&::-webkit-details-marker]:hidden"
      >
        <LuEllipsisVertical size={15} strokeWidth={2.2} aria-hidden="true" />
      </summary>

      {/* Choosing an item closes the menu — every item here either navigates or opens
          something, and a menu left standing behind a dialog it just opened is a menu
          that did not believe it was chosen. */}
      <div
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("button, a")) close();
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

/** A rule between groups of items — a destructive one should never sit flush. */
export function MenuRule() {
  return <hr className="mx-1 my-1.5 border-line-soft" />;
}
