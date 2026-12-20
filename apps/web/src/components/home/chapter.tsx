import type { ReactNode } from "react";

/** A named part of the home page, with a hairline and space above it. */
export default function Chapter({
  title,
  aside,
  children,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="border-t border-line-soft/70 pt-10 max-sm:pt-8">
      <div className="mb-7 flex items-end justify-between gap-4 max-sm:mb-5">
        <h2 className="font-display text-[32px] leading-none tracking-[-0.01em] text-ink max-sm:text-[26px]">
          {title}
          <span className="text-accent-text">.</span>
        </h2>
        {aside}
      </div>
      <div className="flex flex-col gap-10 max-sm:gap-8">{children}</div>
    </section>
  );
}
