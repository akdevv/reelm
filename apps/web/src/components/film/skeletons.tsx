/**
 * The film page paints in two passes: the archive knows the title instantly, TMDB's
 * cast and money arrive after. These hold the shape so the second pass never reflows.
 *
 * Low fidelity on purpose. A skeleton that draws every label, every second line and
 * every hairline is a grey copy of the page, and a grey copy of the page looks broken;
 * these draw the blocks only, and let the real thing supply the detail.
 */

/** One grey block. Width and height come from the caller — a bone is not a component. */
export function Bone({ className = "" }: { className?: string }) {
  return <span className={`block animate-pulse rounded-[5px] bg-raised ${className}`} />;
}

/** The mark and the name every section opens with, at a glance's worth of detail. */
export function HeadSkeleton() {
  return (
    <div aria-hidden="true" className="mb-3 flex items-center gap-2">
      <Bone className="size-3.5 rounded-[4px]" />
      <Bone className="h-3 w-16" />
    </div>
  );
}

/** Prose. A few bars of unequal length is all a paragraph looks like from a distance. */
const WIDTHS = ["w-full", "w-11/12", "w-3/4"];

export function LinesSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5">
      {Array.from({ length: lines }, (_, index) => (
        <Bone key={index} className={`h-3 ${WIDTHS[index % WIDTHS.length]}`} />
      ))}
    </div>
  );
}

/** Faces and one line under each. The character name is detail the shape doesn't need. */
export function CastSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="flex gap-3 overflow-hidden">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="w-27 flex-none max-sm:w-24">
          <Bone className="aspect-2/3 w-full rounded-md" />
          <Bone className="mt-2 h-3 w-4/5" />
        </li>
      ))}
    </ul>
  );
}

/** Bare bays — they drop straight into the Details grid alongside the real facts. */
export function FactsSkeleton({ cells = 3 }: { cells?: number }) {
  return (
    <>
      {Array.from({ length: cells }, (_, index) => (
        <div key={index} aria-hidden="true" className="pt-0.5">
          <Bone className="h-2.5 w-12" />
          <Bone className="mt-2 h-3 w-16" />
        </div>
      ))}
    </>
  );
}

/** The double bay for the director, then single ones — the grid the real one lands in. */
export function CrewSkeleton({ cells = 3 }: { cells?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2">
        <Bone className="h-2.5 w-16" />
        <Bone className="mt-2 h-4 w-40" />
      </div>

      {Array.from({ length: cells }, (_, index) => (
        <div key={index}>
          <Bone className="h-2.5 w-14" />
          <Bone className="mt-2 h-3 w-20" />
        </div>
      ))}
    </div>
  );
}
