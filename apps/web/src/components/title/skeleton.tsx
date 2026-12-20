import Skeleton from "@/components/ui/skeleton";

/**
 * Placeholders for a title page. TMDB data arrives after the archive's, and these keep
 * the layout from shifting.
 */

export function HeadSkeleton() {
  return (
    <div aria-hidden="true" className="mb-3 flex items-center gap-2">
      <Skeleton className="size-3.5 rounded-[4px]" />
      <Skeleton className="h-3 w-16" />
    </div>
  );
}

export function CastSkeleton({ count = 8 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="flex gap-3 overflow-hidden">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="w-27 flex-none max-sm:w-24">
          <Skeleton className="aspect-2/3 w-full rounded-md" />
          <Skeleton className="mt-2 h-3 w-4/5" />
        </li>
      ))}
    </ul>
  );
}

/** Bare cells that sit in the Details grid next to real facts. */
export function FactsSkeleton({ cells = 3 }: { cells?: number }) {
  return (
    <>
      {Array.from({ length: cells }, (_, index) => (
        <div key={index} aria-hidden="true" className="pt-0.5">
          <Skeleton className="h-2.5 w-12" />
          <Skeleton className="mt-2 h-3 w-16" />
        </div>
      ))}
    </>
  );
}

/** A double cell for the director, then single ones. */
export function CrewSkeleton({ cells = 3 }: { cells?: number }) {
  return (
    <div aria-hidden="true" className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
      <div className="sm:col-span-2">
        <Skeleton className="h-2.5 w-16" />
        <Skeleton className="mt-2 h-4 w-40" />
      </div>

      {Array.from({ length: cells }, (_, index) => (
        <div key={index}>
          <Skeleton className="h-2.5 w-14" />
          <Skeleton className="mt-2 h-3 w-20" />
        </div>
      ))}
    </div>
  );
}
