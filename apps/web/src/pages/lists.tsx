import { useState } from "react";
import type { ListInput } from "@reelm/shared";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LuLibrary, LuPlus } from "react-icons/lu";

import StateShell, { Badge } from "@/components/common/state-shell";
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
    <section className="mx-auto max-w-6xl">
      <title>{mine ? "Lists | Reelm." : `@${user}'s lists | Reelm.`}</title>
      <meta
        name="description"
        content="Lists you keep by hand — a season's best, the comfort watches, the ones to get to."
      />

      <header className="flex items-baseline justify-between gap-4">
        <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
          {mine ? "Lists" : `@${user}'s lists`}
          <span className="text-accent-text">.</span>
        </h1>

        {mine && (
          <Button size="sm" onClick={() => setMaking(true)}>
            <LuPlus size={14} strokeWidth={2.4} aria-hidden="true" />
            New list
          </Button>
        )}
      </header>

      {lists.loading && !lists.data ? (
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-64 rounded-md" />
          ))}
        </div>
      ) : rows.length ? (
        <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((list) => (
            <ListCard key={list.id} list={list} mine={mine} />
          ))}
        </div>
      ) : (
        <StateShell
          art={<Badge icon={<LuLibrary size={20} strokeWidth={1.8} />} />}
          title={mine ? "No lists yet" : "Nothing shared"}
          hint={
            mine
              ? "A list is a shelf you fill by hand — a year's best, the comfort watches, what to get to next. It can hold titles you have never archived."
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
