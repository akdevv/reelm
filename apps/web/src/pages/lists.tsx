import { useState } from "react";
import type { ListInput } from "@reelm/shared";
import { Link, useNavigate, useSearchParams } from "react-router";
import { LuPlus } from "react-icons/lu";

import Chocolates from "@/components/common/illustrations/chocolates";
import OwnerBar from "@/components/common/owner-bar";
import PageTitle from "@/components/common/page-title";
import StateShell from "@/components/common/state-shell";
import ListCard from "@/components/lists/list-card";
import ListDialog from "@/components/lists/list-dialog";
import { Button } from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { archivePath, listPath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";

/** Your lists, or a friend's when the URL names one. */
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

  /** Open the new list straight away. */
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
      <title>{mine ? "Lists · Reelm" : `@${user}'s lists · Reelm`}</title>
      <meta name="description" content="Your lists of films and shows." />

      {mine ? (
        <PageTitle
          action={
            <Button size="sm" onClick={() => setMaking(true)}>
              <LuPlus size={14} strokeWidth={2.4} aria-hidden="true" />
              New list
            </Button>
          }
        >
          Lists
        </PageTitle>
      ) : (
        // A friend's lists get the same header as their archive.
        <div className="mb-7 max-sm:pt-[env(safe-area-inset-top)]">
          <OwnerBar
            handle={user!}
            facts={lists.data ? `${rows.length} ${rows.length === 1 ? "list" : "lists"}` : null}
          />
        </div>
      )}

      {lists.loading && !lists.data ? (
        <div className="border-t border-line-soft sm:mt-9">
          {Array.from({ length: 3 }, (_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 border-b border-line-soft py-3.5 max-sm:gap-3 max-sm:py-3"
            >
              <Skeleton className="aspect-2/3 w-19 flex-none max-sm:size-16 rounded-[5px]" />
              <div className="min-w-0 flex-1">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="mt-3 h-2.5 w-28" />
              </div>
            </div>
          ))}
        </div>
      ) : rows.length ? (
        <ul className="border-t border-line-soft sm:mt-9">
          {rows.map((list, index) => (
            <ListCard key={list.id} list={list} mine={mine} index={index} compactMobile />
          ))}
        </ul>
      ) : (
        <StateShell
          className="max-sm:mt-0"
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
