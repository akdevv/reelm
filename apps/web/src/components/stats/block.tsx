import type { ReactNode } from "react";

/** One chart: a heading, a rule, and the chart. */
export default function Block({
  title,
  icon,
  note,
  children,
}: {
  title: string;
  /** The heading icon, sized by the caller. */
  icon?: ReactNode;
  /** A note only where the chart would otherwise mislead, e.g. the minimum or scale. */
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line-soft pt-6.5 pb-7">
      <h2 className="mb-4.5 flex items-center gap-2 text-[13px] font-medium tracking-[-0.01em] text-ink">
        {icon && (
          <span aria-hidden="true" className="flex-none text-ink-3">
            {icon}
          </span>
        )}
        {title}
        {note && (
          <span className="ml-auto pl-3 font-mono text-[10.5px] tracking-[0.03em] text-ink-3">
            {note}
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}
