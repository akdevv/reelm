import type { RefObject } from "react";
import type { ItemRow } from "@reelm/shared";
import Card from "@/components/archive/media-grid/card";
import Row from "@/components/archive/media-grid/row";
import type { View } from "@/components/archive/toolbar/query";
import GridFooter from "@/components/archive/media-grid/footer";

type MediaGridProps = {
  items: ItemRow[];
  view: View;
  total: number;
  loading: boolean;
  error: string | null;
  sentinel: RefObject<HTMLDivElement | null>;
  onRetry: () => void;
};

function ItemsView({ items, view }: Pick<MediaGridProps, "items" | "view">) {
  return view === "compact" ? (
    <ul aria-label="Archive" className="flex flex-col border-y border-line-soft">
      {items.map((item) => (
        <Row key={item.id} item={item} />
      ))}
    </ul>
  ) : (
    <ul
      aria-label="Archive"
      className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-[repeat(auto-fill,minmax(158px,1fr))] sm:gap-x-4.5 sm:gap-y-6"
    >
      {items.map((item, index) => (
        <Card key={item.id} item={item} index={index} />
      ))}
    </ul>
  );
}

export default function MediaGrid({
  items,
  view,
  total,
  loading,
  error,
  sentinel,
  onRetry,
}: MediaGridProps) {
  return (
    <>
      <ItemsView items={items} view={view} />
      <GridFooter
        items={items}
        total={total}
        loading={loading}
        error={error}
        sentinel={sentinel}
        onRetry={onRetry}
      />
    </>
  );
}
