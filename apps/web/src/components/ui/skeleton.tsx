/** One grey block; the caller sizes it. Skeletons stay low detail on purpose. */
export default function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-[5px] bg-raised ${className}`} />;
}

/** A paragraph: a few bars of uneven length. */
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
