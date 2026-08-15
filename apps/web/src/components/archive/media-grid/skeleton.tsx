/** The grid's own shape, at the eighteen cards a first screen holds. */
export default function GridSkeleton() {
  return (
    <ul
      aria-busy="true"
      aria-label="Loading archive"
      className="grid grid-cols-[repeat(auto-fill,minmax(158px,1fr))] gap-x-4.5 gap-y-6"
    >
      {Array.from({ length: 18 }, (_, index) => (
        <li key={index} className="flex animate-pulse flex-col gap-2.5">
          <div className="aspect-2/3 rounded-sm bg-surface" />
          <div className="h-3 w-4/5 rounded-[4px] bg-surface" />
          <div className="h-2.5 w-1/2 rounded-[4px] bg-surface" />
        </li>
      ))}
    </ul>
  );
}
