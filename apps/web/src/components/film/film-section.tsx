import type { ReactNode } from "react";

/**
 * What a section's heading hangs off its right end: "All 24", "Edit". Small, outlined,
 * and the same object as the chips inside the sections, so the row of them across the
 * page reads as one control rather than four different people's buttons.
 */
export const CHIP_BUTTON =
  "inline-flex h-7 flex-none cursor-pointer items-center gap-1.5 rounded-[5px] border border-line-soft bg-raised px-2.5 font-mono text-[11px] whitespace-nowrap text-ink-3 outline-none transition-[color,border-color,transform] duration-150 ease-out hover:border-line hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] motion-reduce:transition-none";

/**
 * On a dark canvas a panel is lighter than the page and casts a shadow, which is how a
 * surface above another surface behaves. On paper both of those invert into problems:
 * pure white against the warm grey page is the brightest thing on the screen, and a
 * drop shadow under it makes a card float over a sheet that has no depth to float in.
 * So on light it is barely tinted, and it lifts on its hairline alone.
 */
export const PANEL =
  "rounded-md border border-line-soft bg-linear-to-b from-surface to-surface/55 shadow-frame inset-ring-1 inset-ring-ink/5 light:from-surface/55 light:to-surface/25 light:shadow-none light:inset-ring-0";

/**
 * Every block on the page opens the same way: a mark, its name in plain words, and room
 * to the right. No rule under it — the panels below already carry their own edges, and a
 * hairline through every heading was one line of furniture per section for no work done.
 */
export default function FilmSection({
  title,
  icon,
  aside,
  children,
  className = "",
}: {
  title: string;
  /** Sized by the caller; the heading only sets its colour. */
  icon?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-[14px] font-medium tracking-[-0.01em] text-ink">
          {icon && (
            <span aria-hidden="true" className="flex-none text-ink-3">
              {icon}
            </span>
          )}
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}
