import type { ReactNode } from "react";

/** A section heading: an icon, a name, and room on the right. */
export function SectionHeading({
  title,
  icon,
  aside,
  className = "",
}: {
  title: string;
  /** Sized by the caller; the heading only sets its colour. */
  icon?: ReactNode;
  aside?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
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
  );
}

export default function Section({
  title,
  icon,
  aside,
  children,
  className = "",
}: {
  title: string;
  icon?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <SectionHeading title={title} icon={icon} aside={aside} className="mb-3" />
      {children}
    </section>
  );
}

/**
 * A heading's "see all" link: a word with an underline. Use a chip for actions instead.
 */
export const SECTION_LINK =
  "font-mono text-[11px] whitespace-nowrap text-ink-3 underline decoration-line decoration-1 underline-offset-4 outline-none transition-[color,text-decoration-color] duration-150 ease-out hover:text-ink hover:decoration-ink-3 focus-visible:text-ink focus-visible:decoration-accent";
