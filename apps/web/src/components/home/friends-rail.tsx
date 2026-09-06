import type { FeedEntry } from "@reelm/shared";

import Card from "@/components/archive/media-grid/card";
import Avatar from "@/components/common/avatar";
import { since } from "@/lib/date";
import ScrollRail from "@/components/home/scroll-rail";
import Skeleton from "@/components/ui/skeleton";

/**
 * What your friends have been filing, on the shelf the archive's own titles use.
 *
 * The one thing added is whose it is — a face and a handle under the poster — because on
 * this page every other card is yours, and a shelf that looked identical would read as a
 * row of your own titles you had forgotten adding. The card links into their archive, so
 * a click lands on their copy rather than a title you may not have.
 */
export default function FriendsRail({ feed, loading }: { feed: FeedEntry[]; loading: boolean }) {
  if (loading && feed.length === 0) {
    return (
      <ul aria-hidden="true" className="flex gap-4 overflow-hidden">
        {Array.from({ length: 6 }, (_, index) => (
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
      {feed.map(({ user, item }, index) => (
        <Card
          key={`${user.id}-${item.id}`}
          item={item}
          index={index}
          compact
          user={user.handle}
          className="w-32 flex-none max-sm:w-26"
          caption={
            // Who filed it, and when. A feed without a clock is a list of strangers'
            // titles in no particular order, which is what this looked like.
            <span className="mt-2 flex min-w-0 items-center gap-1.5">
              <Avatar name={user.name} handle={user.handle} src={user.avatarUrl} size={16} />
              <span className="min-w-0 truncate font-mono text-[10.5px] text-ink-3">
                @{user.handle}
              </span>
              {/* On a phone the card is 104px wide: the handle wins, the clock goes. */}
              {since(item.addedAt) && (
                <span className="flex flex-none items-center gap-1.5 max-sm:hidden">
                  <span aria-hidden="true" className="h-2.5 w-px bg-ink-3/30" />
                  <span className="font-mono text-[10.5px] text-ink-3/80">
                    {since(item.addedAt)}
                  </span>
                </span>
              )}
            </span>
          }
        />
      ))}
    </ScrollRail>
  );
}
