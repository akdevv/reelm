import { Fragment, type ReactNode } from "react";

/**
 * The line of small facts a title carries everywhere it appears: year · kind · runtime.
 *
 * Four places drew this by hand, each with its own dot at its own opacity, which is three
 * more separators than one idea needs. Falsy entries drop out, so a caller can list every
 * fact it might have and let the row decide which ones it actually has.
 */
export default function FactRow({
  facts,
  className = "",
  dotClassName = "text-ink-3/45",
}: {
  facts: ReactNode[];
  className?: string;
  /** How quiet the separator is — quieter than the facts it separates, always. */
  dotClassName?: string;
}) {
  const shown = facts.filter(Boolean);

  return (
    <p className={`flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`}>
      {shown.map((fact, index) =>
        index === 0 ? (
          <Fragment key={index}>{fact}</Fragment>
        ) : (
          // The dot travels with the fact it introduces. Loose, it was left stranded at
          // the end of a line whenever the row wrapped.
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
