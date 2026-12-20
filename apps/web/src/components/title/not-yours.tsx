import { useState } from "react";
import { useNavigate } from "react-router";
import type { ItemType, Status } from "@reelm/shared";
import { LuBookmark, LuCheck } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section";
import { api } from "@/lib/api";
import { titlePath } from "@/lib/paths";
import { useImport } from "@/lib/use-import";

/**
 * Shown instead of your take on a title you haven't archived. Both buttons add it, with
 * different statuses, then open its real page.
 */
export default function NotYours({ tmdbKey, type }: { tmdbKey: string; type: ItemType }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const { locked } = useImport();

  const file = async (status: Status) => {
    if (busy) return;
    setBusy(status);
    setFailed(false);
    try {
      const item = await api.items.create({ tmdbKey, status });
      navigate(titlePath(type, item.id), { replace: true });
    } catch {
      setFailed(true);
      setBusy(null);
    }
  };

  return (
    <section>
      <SectionHeading title="Not in your archive" className="mb-3" />

      <div className="rounded-lg border border-line-soft bg-raised/40 p-5">
        <p className="max-w-[46ch] text-[13.5px] leading-relaxed text-ink-2">
          You have not filed this one. Put it on the watchlist to come back to it, or mark it
          watched if you have already seen it.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Button disabled={!!busy || locked} onClick={() => file("watchlist")}>
            <LuBookmark size={14} aria-hidden="true" />
            {busy === "watchlist" ? "Adding" : "Add to watchlist"}
          </Button>

          <Button variant="secondary" disabled={!!busy || locked} onClick={() => file("watched")}>
            <LuCheck size={14} aria-hidden="true" />
            {busy === "watched" ? "Adding" : "I've seen it"}
          </Button>
        </div>

        {locked && <p className="mt-3 text-[12.5px] text-ink-3">Paused while your import runs.</p>}
        {failed && <p className="mt-3 text-[12.5px] text-danger">That didn't save. Try again.</p>}
      </div>
    </section>
  );
}
