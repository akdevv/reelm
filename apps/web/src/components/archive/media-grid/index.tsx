import type { ReactNode, RefObject } from "react";
import type { ItemRow } from "@reelm/shared";
import { LuRotateCw, LuTriangleAlert } from "react-icons/lu";
import Card from "@/components/archive/media-grid/card";
import Row from "@/components/archive/media-grid/row";
import type { View } from "@/components/archive/toolbar/query";
import Loader from "@/components/common/loader";
import { Button } from "@/components/ui/button";

type MediaGridProps = {
  items: ItemRow[];
  view: View;
  total: number;
  loading: boolean;
  error: string | null;
  sentinel: RefObject<HTMLDivElement | null>;
  onRetry: () => void;
};

type FooterProps = Pick<MediaGridProps, "total" | "loading" | "error" | "sentinel" | "onRetry"> & {
  loaded: number;
};

const MUTED = "font-mono text-[11px] text-ink-3 tabular-nums";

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

function FooterLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full items-center gap-4">
      <span aria-hidden="true" className="h-px flex-1 bg-line-soft" />
      <span className="flex flex-none items-center whitespace-nowrap">{children}</span>
      <span aria-hidden="true" className="h-px flex-1 bg-line-soft" />
    </div>
  );
}

function Count({ value, unit }: { value: ReactNode; unit: string }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span className={`${MUTED} text-[12px]`}>{value}</span>
      <span className="text-[10px] tracking-[0.09em] text-ink-3 uppercase">{unit}</span>
    </span>
  );
}

function LoadFailed({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2.5 rounded-[11px] border border-line-soft bg-surface py-1.5 pr-1.5 pl-3"
    >
      <LuTriangleAlert size={13} strokeWidth={2.2} aria-hidden="true" className="text-danger" />

      <span className={MUTED}>{message ?? "couldn’t load more"}</span>

      <Button
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="h-7 gap-1.5 rounded-[5px] px-2 font-mono text-[11px]"
      >
        <LuRotateCw size={11} strokeWidth={2.4} aria-hidden="true" />
        retry
      </Button>
    </div>
  );
}

function Footer({ loaded, total, loading, error, sentinel, onRetry }: FooterProps) {
  const state = error ? "failed" : loading ? "loading" : loaded >= total ? "done" : "partial";

  return (
    <div
      ref={sentinel}
      role="status"
      className="mt-10 flex min-h-9 items-center justify-center pb-2"
    >
      <FooterLine>
        {state === "failed" && <LoadFailed message={error} onRetry={onRetry} />}

        {state === "loading" && <Loader size={16} text="loading more" />}

        {state === "done" && <Count value={total} unit={total === 1 ? "title" : "titles"} />}

        {state === "partial" && (
          <Count
            value={
              <>
                {loaded}
                <span className="px-1 text-ink-3/50">/</span>
                {total}
              </>
            }
            unit="loaded"
          />
        )}
      </FooterLine>
    </div>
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
      <Footer
        loaded={items.length}
        total={total}
        loading={loading}
        error={error}
        sentinel={sentinel}
        onRetry={onRetry}
      />
    </>
  );
}
