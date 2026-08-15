import Skeleton from "@/components/ui/skeleton";

/** The shape the numbers land in, at a glance's worth of detail. */
export default function StatsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading your numbers">
      <div className="grid items-end gap-x-10 gap-y-8 py-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div>
          <Skeleton className="h-2.5 w-24" />
          <Skeleton className="mt-5 h-24 w-72 max-w-full" />
          <Skeleton className="mt-5 h-3 w-64 max-w-full" />
        </div>
        <div>
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="mt-4 h-3 w-48" />
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(128px,1fr))] border-y border-line-soft max-sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="border-l border-line-soft px-5 py-4.5 first:border-l-0 first:pl-0"
          >
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="mt-3 h-6 w-14" />
            <Skeleton className="mt-3 h-2.5 w-20" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(340px,100%),1fr))] gap-x-11">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="border-b border-line-soft pt-6.5 pb-7">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-5 h-24 w-full rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
