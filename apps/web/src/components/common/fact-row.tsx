import { Fragment, type ReactNode } from "react";

/** A row of small facts (year · kind · runtime). Falsy entries drop out. */
export default function FactRow({
  facts,
  className = "",
  dotClassName = "text-ink-3/45",
}: {
  facts: ReactNode[];
  className?: string;
  dotClassName?: string;
}) {
  const shown = facts.filter(Boolean);

  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      {shown.map((fact, index) =>
        index === 0 ? (
          <Fragment key={index}>{fact}</Fragment>
        ) : (
          // The dot sticks to its fact, so it never ends a wrapped line.
          <span key={index} className="flex items-center gap-x-2">
            <span aria-hidden="true" className={dotClassName}>
              ·
            </span>
            {fact}
          </span>
        ),
      )}
    </p>
  );
}
