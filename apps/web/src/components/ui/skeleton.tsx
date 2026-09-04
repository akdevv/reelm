/**
 * One grey block. Width and height come from the caller — a bone is not a component.
 *
 * Low fidelity on purpose. A skeleton that draws every label, every second line and every
 * hairline is a grey copy of the page, and a grey copy of the page looks broken; these
 * draw the blocks only, and let the real thing supply the detail.
 */
export default function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-[5px] bg-raised ${className}`} />;
}

/** Prose. A few bars of unequal length is all a paragraph looks like from a distance. */
const WIDTHS = ["w-full", "w-11/12", "w-3/4"];

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5">
      {Array.from({ length: lines }, (_, index) => (
        <Skeleton key={index} className={`h-3 ${WIDTHS[index % WIDTHS.length]}`} />
      ))}
    </div>
  );
}
