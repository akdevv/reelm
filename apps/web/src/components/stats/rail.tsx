import type { ReactNode } from "react";

/**
 * The rail under the hero: ruled top and bottom, one cell per fact, divided by hairlines
 * rather than boxed. Numbers are serif; a fact whose answer is a word (a genre name) is
 * set in sans and accented, because a word in 30px serif reads as a heading.
 */
export default function Rail({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] border-y border-line-soft max-sm:grid-cols-2">
      {children}
    </div>
  );
}

export function Cell({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="flex flex-col border-l border-line-soft px-5 pt-4.5 pb-4.5 first:border-l-0 first:pl-0 max-sm:px-4 max-sm:odd:border-l-0 max-sm:odd:pl-0 max-sm:[&:nth-child(n+3)]:border-t max-sm:[&:nth-child(n+3)]:border-line-soft max-sm:[&:last-child:nth-child(odd)]:col-span-2">
      <p className="font-mono text-[10.5px] tracking-[0.07em] text-ink-3 uppercase">{label}</p>

      <p className="mt-2.5 font-display text-[30px] leading-[1.1] tracking-[-0.01em] tabular-nums text-ink">
        {value}
      </p>

      {sub && <p className="mt-auto pt-1.5 font-mono text-[11px] text-ink-3">{sub}</p>}
    </div>
  );
}
