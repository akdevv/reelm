import type { ReactNode, RefObject } from "react";
import type { ItemRow } from "@reelm/shared";
import { LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import Loader from "@/components/common/loader";
import { Button } from "@/components/ui/button";

type FooterProps = {
  items: ItemRow[];
  total: number;
  loading: boolean;
  error: string | null;
  sentinel: RefObject<HTMLDivElement | null>;
  onRetry: () => void;
};

const MUTED = "font-mono text-[11px] text-ink-3 tabular-nums";

/** The pill at the end of the list: count, progress or failure. */
function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex flex-none animate-[rise_500ms_var(--ease-out)_backwards] items-center gap-2.5 rounded-full border border-line-soft bg-surface/60 py-2 pr-4 pl-4">
      {children}
    </span>
  );
}

function Dot() {
  return <span aria-hidden="true" className="size-1 flex-none rounded-full bg-line" />;
}

function FooterLine({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-full items-center gap-4">
      <span aria-hidden="true" className="h-px flex-1 bg-linear-to-r from-transparent to-line" />
      {children}
      <span aria-hidden="true" className="h-px flex-1 bg-linear-to-l from-transparent to-line" />
    </div>
  );
}

const SAID = "text-[12.5px] tracking-[-0.01em] whitespace-nowrap text-ink-2";

function EndOfList({ total }: { total: number }) {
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

/** Paused: the sentinel is below the fold and the next page hasn't been asked for. */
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

/** Loading and failure get their own shapes; failure needs a real retry button. */
function LoadFailed({ message, onRetry }: { message: string | null; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-2.5 rounded-[11px] border border-line-soft bg-surface py-1.5 pr-1.5 pl-3"
    >
      <LuTriangleAlert size={13} strokeWidth={2.2} aria-hidden="true" className="text-danger" />

      <span className={MUTED}>{message ?? "couldn’t load more"}</span>

      <Button variant="outline" size="sm" onClick={onRetry}>
        <LuRotateCw size={13} strokeWidth={2.2} aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}

export default function GridFooter({
  items,
  total,
  loading,
  error,
  sentinel,
  onRetry,
}: FooterProps) {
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
