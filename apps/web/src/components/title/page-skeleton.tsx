import { CastSkeleton, FactsSkeleton, HeadSkeleton } from "@/components/title/skeleton";
import Skeleton, { SkeletonText } from "@/components/ui/skeleton";

/** The first paint, before the archive has even said what the title is. */
export default function PageSkeleton({ sections = 3 }: { sections?: 3 | 4 }) {
  return (
    <div aria-busy="true" aria-label="Loading title" className="relative -mt-5 sm:-mt-12">
      {/* Mirrors the hero exactly, bleed and all, so the real thing lands where this sat. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 h-150 w-screen -translate-x-1/2 animate-pulse bg-linear-to-b from-surface to-canvas max-sm:h-107"
      />

      <div className="relative flex items-end gap-7 pt-58 max-sm:flex-col max-sm:items-start max-sm:gap-4 max-sm:pt-38">
        <Skeleton className="aspect-2/3 w-46 flex-none rounded-sm max-sm:w-30" />
        <div className="flex-1 pb-1.5 max-sm:w-full max-sm:pb-0">
          <Skeleton className="h-11 w-2/3 max-sm:h-8 max-sm:w-4/5" />
          <Skeleton className="mt-4 h-3 w-40 max-sm:mt-3" />
          <Skeleton className="mt-5 h-9 w-24 rounded-sm max-sm:mt-4" />
        </div>
      </div>

      {/* The page's outline, nothing inside it — headed blocks and a rail. A show gets one
          more than a film, for the seasons. */}
      <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px] max-sm:mt-8">
        <div className="flex min-w-0 flex-col gap-10 max-sm:gap-8">
          <div>
            <HeadSkeleton />
            <SkeletonText />
          </div>
          <div>
            <HeadSkeleton />
            <Skeleton className="h-15 w-full rounded-md" />
          </div>
          {sections === 4 && (
            <div>
              <HeadSkeleton />
              <Skeleton className="h-7 w-64 max-w-full rounded-[5px]" />
            </div>
          )}
          <div>
            <HeadSkeleton />
            <CastSkeleton />
          </div>
        </div>

        <div>
          <HeadSkeleton />
          <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
            <FactsSkeleton cells={6} />
          </dl>
        </div>
      </div>
    </div>
  );
}
