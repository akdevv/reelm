import type { ItemRow } from "@reelm/shared";

import Card from "@/components/archive/media-grid/card";
import Skeleton from "@/components/ui/skeleton";
import ScrollRail from "@/components/home/scroll-rail";

/** A shelf of titles using the archive's card at shelf size. */
export default function PosterRail({
  items,
  loading,
  count = 6,
  user,
}: {
  items: ItemRow[];
  loading: boolean;
  count?: number;
  /** Whose shelf this is. A friend's card opens their copy. */
  user?: string;
}) {
  if (loading && items.length === 0) {
    return (
      <ul aria-hidden="true" className="flex gap-4 overflow-hidden">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="w-32 flex-none max-sm:w-26">
            <Skeleton className="aspect-2/3 w-full rounded-sm" />
            <Skeleton className="mt-2.5 h-3 w-4/5" />
            <Skeleton className="mt-2 h-2.5 w-2/5" />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <ScrollRail>
      {items.map((item, index) => (
        <Card
          key={item.id}
          item={item}
          index={index}
          compact
          user={user}
          className="w-32 flex-none max-sm:w-26"
        />
      ))}
    </ScrollRail>
  );
}
