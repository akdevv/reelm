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

type FooterProps = Pick<
  MediaGridProps,
  "items" | "total" | "loading" | "error" | "sentinel" | "onRetry"
>;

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

/**
 * Whatever the bottom of the list has to say, in the one object that says it.
 *
 * Fully round, so it reads as a stop among a page of square-cornered cards, and quiet
 * enough to be the last thing on the page without becoming the loudest. Every state
 * wears it — the count, the progress, the failure — because they are the same sentence
 * in different moods, and three different shapes made the foot of the page flicker
 * between them as the rows came in.
 */
function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex flex-none animate-[rise_500ms_var(--ease-out)_backwards] items-center gap-2.5 rounded-full border border-line-soft bg-surface/60 py-2 pr-4 pl-4">
      {children}
    </span>
  );
}

/** The 4px full stop between two halves of the pill's sentence. */
function Dot() {
  return <span aria-hidden="true" className="size-1 flex-none rounded-full bg-line" />;
}

function FooterLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full items-center gap-4">
      {/* Strongest where they meet the pill and gone by the margins — a flat hairline
          running wall to wall is a divider between two things, and there is nothing
          under this one. */}
      <span aria-hidden="true" className="h-px flex-1 bg-linear-to-r from-transparent to-line" />
      {children}
      <span aria-hidden="true" className="h-px flex-1 bg-linear-to-l from-transparent to-line" />
    </div>
  );
}

const SAID = "text-[12.5px] tracking-[-0.01em] whitespace-nowrap text-ink-2";

function EndOfList({ total }: Pick<MediaGridProps, "total">) {
  return (
    <Pill>
      <span className={SAID}>That’s all</span>
      <Dot />
      <span className={MUTED}>
        {total.toLocaleString()} {total === 1 ? "title" : "titles"}
      </span>
    </Pill>
  );
}

/** Paused part-way: the sentinel is below the fold and the next page has not been asked for. */
function Partial({ loaded, total }: { loaded: number; total: number }) {
  return (
    <Pill>
      <span className={SAID}>More below</span>
      <Dot />
      <span className={MUTED}>
        {loaded.toLocaleString()}
        <span className="px-1 text-ink-3/50">/</span>
        {total.toLocaleString()}
      </span>
    </Pill>
  );
}

/**
 * Loading and failure keep their own shapes. The pill is for a list that has stopped —
 * a spinner in it read as a state that had settled, and a failure needs a box that can
 * hold a real retry button rather than a word in a sentence.
 */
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

function Footer({ items, total, loading, error, sentinel, onRetry }: FooterProps) {
  const loaded = items.length;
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
        {state === "partial" && <Partial loaded={loaded} total={total} />}
        {state === "done" && <EndOfList total={total} />}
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
