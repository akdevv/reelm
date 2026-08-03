import type { ReactNode } from "react";

/**
 * One finding: a name, a rule under the whole thing, and the chart between.
 *
 * These were numbered 01–06, which was a lie the layout told on itself — the grid wraps,
 * so at most widths the fourth block sat to the left of the third, and the page carried a
 * hand-maintained counter that shifted whenever a filter hid a block. Numbering belongs
 * on things with an order: steps, ranks. Six independent charts have none.
 */
export default function Block({
  title,
  icon,
  note,
  children,
}: {
  title: string;
  /**
   * The mark the heading opens with — sized by the caller, coloured here, the way every
   * section heading in the app already works. It is what makes six stacked findings
   * scannable at a glance; it is not a decoration on the finding itself, which is why
   * nothing inside a block carries one.
   */
  icon?: ReactNode;
  /**
   * Only where the chart would otherwise mislead — the floor it applies, the scale it is
   * drawn against. Not a count of its own rows: every block carrying a right-aligned
   * caption made the captions furniture, and buried the two that say something.
   */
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
