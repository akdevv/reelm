import { useState } from "react";
import type { ListInput, ListTitle } from "@reelm/shared";
import { Link, useNavigate, useParams } from "react-router";
import {
  LuFilm,
  LuLibrary,
  LuLock,
  LuPencil,
  LuPlus,
  LuTrash2,
  LuTriangleAlert,
  LuTv,
  LuUsers,
  LuX,
} from "react-icons/lu";

import ConfirmDialog from "@/components/common/confirm-dialog";
import Poster from "@/components/common/poster";
import StateShell, { Badge } from "@/components/common/state-shell";
import AddTitlesDialog from "@/components/lists/add-titles-dialog";
import ListDialog from "@/components/lists/list-dialog";
import Menu, { MenuItem, MenuRule } from "@/components/ui/menu";
import Skeleton from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { titlePath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/use-session";

/**
 * One list, and everything in it.
 *
 * A list is read the same way whoever owns it — what changes is which controls are on the
 * page. The server has already decided that (`canAdd`, `canEdit`); nothing here re-derives
 * it from the ids, so the page and the API can't disagree about who may do what.
 */
export default function ListPage() {
  const { id } = useParams();
  const listId = Number(id);
  const { user: me } = useSession();
  const navigate = useNavigate();

  const [stamp, setStamp] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = useApi((signal) => api.lists.get(listId, signal), [listId, stamp]);
  const list = state.data;
  const reload = () => setStamp((n) => n + 1);

  const run = async (work: () => Promise<unknown>, after: () => void = reload) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      after();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "that didn't go through");
    } finally {
      setBusy(false);
    }
  };

  if (state.error || (!state.loading && !list)) {
    return (
      <StateShell
        art={
          <Badge icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />} />
        }
        title="No such list"
        hint={
          state.error ??
          "It may have been deleted, or it may be private. A private list is invisible to everyone but the person who made it."
        }
      >
        <Button asChild variant="secondary">
          <Link to="/lists">Your lists</Link>
        </Button>
      </StateShell>
    );
  }

  const mine = !!list && me?.id === list.userId;

  return (
    <section className="mx-auto max-w-6xl">
      <title>{list ? `${list.name} | Reelm.` : "List | Reelm."}</title>

      {!list ? (
        <PageSkeleton />
      ) : (
        <>
          <header className="flex items-start justify-between gap-5">
            <div className="min-w-0">
              <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
                {list.name}
                <span className="text-accent-text">.</span>
              </h1>

              {list.note && (
                <p className="mt-3 max-w-[60ch] text-[14px] leading-relaxed text-ink-2">
                  {list.note}
                </p>
              )}

              <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px] text-ink-3">
                <span className="tabular-nums">
                  {list.count} {list.count === 1 ? "title" : "titles"}
                </span>
                <span aria-hidden="true" className="text-ink-3/50">
                  ·
                </span>
                {/* Somebody else's list says whose before it says how open it is. */}
                {mine ? (
                  <span className="inline-flex items-center gap-1.5">
                    {list.visibility === "friends" ? (
                      <>
                        <LuUsers size={11} strokeWidth={2} aria-hidden="true" />
                        {list.open ? "Friends can add" : "Friends can read"}
                      </>
                    ) : (
                      <>
                        <LuLock size={11} strokeWidth={2} aria-hidden="true" />
                        Only you
                      </>
                    )}
                  </span>
                ) : (
                  <Link
                    to={`/u/${list.owner.handle}`}
                    className="underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 ease-out hover:text-ink hover:decoration-accent"
                  >
                    @{list.owner.handle}
                  </Link>
                )}
              </p>
            </div>

            <div className="flex flex-none items-center gap-2">
              {list.canAdd && (
                <Button size="sm" onClick={() => setAdding(true)}>
                  <LuPlus size={14} strokeWidth={2.4} aria-hidden="true" />
                  Add titles
                </Button>
              )}

              {list.canEdit && (
                <Menu label="List actions">
                  <MenuItem
                    icon={<LuPencil size={14} strokeWidth={2} />}
                    onClick={() => setEditing(true)}
                  >
                    Edit list
                  </MenuItem>
                  <MenuRule />
                  <MenuItem
                    danger
                    icon={<LuTrash2 size={14} strokeWidth={2} />}
                    disabled={busy}
                    onClick={() => setConfirming(true)}
                  >
                    Delete list
                  </MenuItem>
                </Menu>
              )}
            </div>
          </header>

          {error && <p className="mt-5 font-mono text-[11.5px] text-danger">{error}</p>}

          {list.titles.length ? (
            <ul className="mt-9 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
              {list.titles.map((entry) => (
                <TitleTile
                  key={entry.tmdbKey}
                  entry={entry}
                  /** Owner removes anything; a collaborator only what they put there. */
                  removable={list.canEdit || (list.canAdd && entry.addedBy?.id === me?.id)}
                  busy={busy}
                  onRemove={() => void run(() => api.lists.removeTitle(list.id, entry.tmdbKey))}
                  showAdder={list.open || !mine}
                />
              ))}
            </ul>
          ) : (
            <StateShell
              art={<Badge icon={<LuLibrary size={20} strokeWidth={1.8} />} />}
              title="Nothing in it yet"
              hint={
                list.canAdd
                  ? "Search TMDB and put something in. A list can hold a title you have never archived."
                  : "Whoever made this list has not filled it yet."
              }
            >
              {list.canAdd ? (
                <Button onClick={() => setAdding(true)}>
                  <LuPlus size={14} strokeWidth={2.4} aria-hidden="true" />
                  Add titles
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link to="/lists">Your lists</Link>
                </Button>
              )}
            </StateShell>
          )}

          <AddTitlesDialog
            open={adding}
            listName={list.name}
            already={list.titles.map((entry) => entry.tmdbKey)}
            onAdd={(tmdbKey) => api.lists.add(list.id, tmdbKey).then(() => undefined)}
            // One read when the run of adds is over, rather than one per title.
            onClose={() => {
              setAdding(false);
              reload();
            }}
          />

          <ListDialog
            open={editing}
            list={list}
            busy={busy}
            error={error}
            onClose={() => setEditing(false)}
            onSave={(input: ListInput) =>
              void run(
                () => api.lists.update(list.id, input),
                () => {
                  setEditing(false);
                  reload();
                },
              )
            }
          />

          <ConfirmDialog
            open={confirming}
            busy={busy}
            title={`Delete ${list.name}?`}
            body="The list goes for good, along with what anyone added to it. No archive is touched."
            confirmLabel="Delete"
            onCancel={() => setConfirming(false)}
            onConfirm={() =>
              void run(
                () => api.lists.remove(list.id),
                () => navigate("/lists"),
              )
            }
          />
        </>
      )}
    </section>
  );
}

/**
 * One title in the list. It links into your archive when you have the row, and to nothing
 * when you don't — a list can hold a film you have never filed, and a dead link would be
 * a worse answer than a poster that simply sits there.
 */
function TitleTile({
  entry,
  removable,
  busy,
  showAdder,
  onRemove,
}: {
  entry: ListTitle;
  removable: boolean;
  busy: boolean;
  /** Who added it only matters on a list more than one person writes to. */
  showAdder: boolean;
  onRemove: () => void;
}) {
  const art = (
    <Poster
      path={entry.posterPath}
      title={entry.title}
      className="rounded-sm shadow-card ring-1 ring-ink/10 transition-[scale] duration-200 ease-out group-hover:scale-[1.015]"
    />
  );

  return (
    <li className="group relative">
      {entry.itemId ? (
        <Link
          to={titlePath(entry.type, entry.itemId)}
          className="block outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          {art}
        </Link>
      ) : (
        art
      )}

      {removable && (
        <button
          type="button"
          disabled={busy}
          onClick={onRemove}
          aria-label={`Remove ${entry.title}`}
          className="absolute top-1.5 right-1.5 grid size-7 cursor-pointer place-items-center rounded-[6px] border border-line-soft/70 bg-canvas/80 text-ink-3 opacity-0 backdrop-blur-md transition-[opacity,color,border-color] duration-150 ease-out group-hover:opacity-100 hover:border-line hover:text-ink focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50"
        >
          <LuX size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}

      <p className="mt-2.5 truncate text-[13.5px] text-ink">{entry.title}</p>

      <p className="mt-1 flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
        {entry.type === "show" ? (
          <LuTv size={11} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <LuFilm size={11} strokeWidth={2.2} aria-hidden="true" />
        )}
        {entry.year ?? "—"}
        {showAdder && entry.addedBy && (
          <>
            <span aria-hidden="true" className="text-ink-3/50">
              ·
            </span>
            <span className="truncate">@{entry.addedBy.handle}</span>
          </>
        )}
      </p>
    </li>
  );
}

const PageSkeleton = () => (
  <>
    <Skeleton className="h-11 w-72" />
    <Skeleton className="mt-4 h-3 w-40" />
    <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-5">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i}>
          <Skeleton className="aspect-2/3 w-full rounded-sm" />
          <Skeleton className="mt-2.5 h-3 w-4/5" />
        </div>
      ))}
    </div>
  </>
);
