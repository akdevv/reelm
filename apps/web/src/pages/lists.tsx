import { useState } from "react";
import type { ListInput } from "@reelm/shared";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LuPlus } from "react-icons/lu";

import Chocolates from "@/components/common/illustrations/chocolates";
import OwnerBar from "@/components/common/owner-bar";
import StateShell from "@/components/common/state-shell";
import ListCard from "@/components/lists/list-card";
import ListDialog from "@/components/lists/list-dialog";
import { Button } from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { archivePath, listPath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";

/**
 * Every list you keep — or a friend's, when the address names one.
 *
 * A list is not a filter over the archive: it can hold a title nobody has archived, and
 * more than one person can put things in it. So it gets its own page rather than a fold
 * of the archive's toolbar.
 */
export default function Lists() {
  const [params] = useSearchParams();
  const user = params.get("user") ?? undefined;
  const navigate = useNavigate();

  const [making, setMaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lists = useApi((signal) => api.lists.all(user, signal), [user]);
  const rows = lists.data ?? [];
  const mine = !user;

  /** Straight into the new list: you made it to put something in it. */
  const create = async (input: ListInput) => {
    setBusy(true);
    setError(null);
    try {
      const list = await api.lists.create(input);
      setMaking(false);
      void navigate(listPath(list.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "could not make that list");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl">
      <title>{mine ? "Lists | Reelm." : `@${user}'s lists | Reelm.`}</title>
      <meta
        name="description"
        content="Lists you keep by hand. A season's best, the comfort watches, the ones to get to."
      />

      {mine ? (
        <header className="flex items-baseline justify-between gap-4">
          <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
            Lists<span className="text-accent-text">.</span>
          </h1>

          <Button size="sm" onClick={() => setMaking(true)}>
            <LuPlus size={14} strokeWidth={2.4} aria-hidden="true" />
            New list
          </Button>
        </header>
      ) : (
        // Somebody else's shelf is headed the way their archive is: their face, their
        // name, and the way back to them.
        <OwnerBar
          handle={user!}
          facts={lists.data ? `${rows.length} ${rows.length === 1 ? "list" : "lists"}` : null}
        />
      )}

      {lists.loading && !lists.data ? (
        <div className="mt-9 border-t border-line-soft">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-line-soft py-3.5">
              <Skeleton className="aspect-2/3 w-19 flex-none rounded-[5px]" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="mt-3 h-2.5 w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : rows.length ? (
        <ul className="mt-9 border-t border-line-soft">
          {rows.map((list, index) => (
            <ListCard key={list.id} list={list} mine={mine} index={index} />
          ))}
        </ul>
      ) : (
        <StateShell
          art={<Chocolates />}
          title={mine ? "An empty box" : "Nothing shared"}
          hint={
            mine
              ? "A list is a box of chocolates. A year's best, the comfort watches, what to get to next. Make one and start filling it."
              : `@${user} keeps no list you can read. A private list stays private, friends or not.`
          }
        >
          {mine ? (
            <Button onClick={() => setMaking(true)}>
              <LuPlus size={14} strokeWidth={2.4} aria-hidden="true" />
              Make the first one
            </Button>
          ) : (
            <Button asChild variant="secondary">
              <Link to={archivePath(user)}>Back to their archive</Link>
            </Button>
          )}
        </StateShell>
      )}

      {lists.error && <p className="mt-6 font-mono text-[11.5px] text-danger">{lists.error}</p>}

      <ListDialog
        open={making}
        busy={busy}
        error={error}
        onClose={() => setMaking(false)}
        onSave={(input) => void create(input)}
      />
    </section>
  );
}
