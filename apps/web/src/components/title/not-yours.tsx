import { useState } from "react";
import { useNavigate } from "react-router";
import type { ItemType, Status } from "@reelm/shared";
import { LuBookmark, LuCheck } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section";
import { api } from "@/lib/api";
import { titlePath } from "@/lib/paths";

/**
 * What stands where your take would, on a title you have not archived.
 *
 * A recc opens this page to be read, not to be filed, so filing is an offer rather than
 * the thing a click does. Both buttons write the same row and differ only in the status
 * they set — "seen it" is the honest answer to half the reccs you will be shown, and
 * without it the only way to say so is to watchlist a film you watched in 2011.
 *
 * Either one lands you on the real page for the row, which is where every other part of
 * the app can then reach it.
 */
export default function NotYours({ tmdbKey, type }: { tmdbKey: string; type: ItemType }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);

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
          <Button disabled={!!busy} onClick={() => file("watchlist")}>
            <LuBookmark size={14} aria-hidden="true" />
            {busy === "watchlist" ? "Adding" : "Add to watchlist"}
          </Button>

          <Button variant="secondary" disabled={!!busy} onClick={() => file("watched")}>
            <LuCheck size={14} aria-hidden="true" />
            {busy === "watched" ? "Adding" : "I've seen it"}
          </Button>
        </div>

        {failed && <p className="mt-3 text-[12.5px] text-danger">That didn't save. Try again.</p>}
      </div>
    </section>
  );
}
