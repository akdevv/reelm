import { useState } from "react";
import type { ListInput, ListTitle } from "@reelm/shared";
import { Link, useNavigate, useParams } from "react-router";
import { LuLock, LuPencil, LuPlus, LuTrash2, LuUsers, LuX } from "react-icons/lu";

import Avatar from "@/components/common/avatar";
import Chocolates from "@/components/common/illustrations/chocolates";
import LostSignal from "@/components/common/illustrations/lost-signal";
import Totem from "@/components/common/illustrations/totem";
import ConfirmDialog from "@/components/common/confirm-dialog";
import Poster from "@/components/common/poster";
import StateShell from "@/components/common/state-shell";
import AddTitlesDialog from "@/components/lists/add-titles-dialog";
import ListDialog from "@/components/lists/list-dialog";
import Menu, { MenuItem, MenuRule } from "@/components/ui/menu";
import Skeleton from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { since } from "@/lib/date";
import { profilePath, titlePath } from "@/lib/paths";
import { useApi } from "@/lib/use-api";
import { useSession } from "@/lib/use-session";

const Rule = () => (
  <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35 max-sm:hidden" />
);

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
  // The title the ✕ was pressed on. Removing is quiet and easy to do by accident on a
  // list somebody else can also read, so it asks first.
  const [dropping, setDropping] = useState<ListTitle | null>(null);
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
    // The API answers "not found" for a list that never existed and for one that is not
    // yours to read — deliberately, so an id cannot confirm a private list exists. Both
    // get the same words here; anything else is a real failure and says so.
    const missing = !state.error || state.error === "not found";

    return (
      <StateShell
        art={missing ? <Totem /> : <LostSignal />}
        title={missing ? "No such list" : "Couldn't load that list"}
        hint={
          missing
            ? "It was deleted, or it is private. If someone sent you this link, ask them to open the list to friends."
            : state.error!
        }
      >
        <Button asChild variant="secondary">
          <Link to="/lists">Your lists</Link>
        </Button>
      </StateShell>
    );
  }

  const mine = !!list && me?.id === list.userId;

  // Naming the adder only says something when the list has more than one. On a list one
  // person filled, it repeated the name in the header under every poster.
  const shared = new Set((list?.titles ?? []).map((entry) => entry.addedBy?.id)).size > 1;
  const updated = list && since(list.updatedAt);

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

              {/* Whose list this is ranks second only to what it is called, so it gets a
                  line of its own under the name rather than a clause in the fact row. */}
              {!mine && (
                <Link
                  to={profilePath(list.owner.handle)}
                  className="group mt-4 inline-flex items-center gap-2.5 outline-none"
                >
                  <Avatar
                    name={list.owner.name}
                    handle={list.owner.handle}
                    src={list.owner.avatarUrl}
                    size={28}
                    className="transition-transform duration-150 ease-out group-hover:scale-[1.04]"
                  />
                  <span className="text-[15px] text-ink transition-colors duration-150 ease-out group-hover:text-accent-text group-focus-visible:text-accent-text">
                    {list.owner.name ?? `@${list.owner.handle}`}
                  </span>
                  {list.owner.name && (
                    <span className="font-mono text-[11.5px] text-ink-3">@{list.owner.handle}</span>
                  )}
                </Link>
              )}

              {list.note && (
                <p className="mt-4 max-w-[60ch] text-[14px] leading-relaxed text-ink-2">
                  {list.note}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
                {/* Who can get in is the fact that changes what the list is, so it gets an
                    object of its own rather than a third clause in a run of grey type. */}
                <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-soft bg-raised/50 py-1 pr-2.5 pl-2 text-[11.5px] text-ink-2">
                  {list.visibility === "friends" ? (
                    <LuUsers size={12} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                  ) : (
                    <LuLock size={12} strokeWidth={2} aria-hidden="true" className="text-ink-3" />
                  )}
                  {mine
                    ? list.visibility === "friends"
                      ? list.open
                        ? "Friends can add"
                        : "Friends can read"
                      : "Only you"
                    : list.open
                      ? "You can add"
                      : "Shared with you"}
                </span>

                <span className="flex items-center gap-2.5 font-mono text-[11px] text-ink-3">
                  <span className="tabular-nums">
                    {list.count} {list.count === 1 ? "title" : "titles"}
                  </span>
                  {updated && (
                    <>
                      <Rule />
                      <span>updated {updated}</span>
                    </>
                  )}
                </span>
              </div>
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
                  onRemove={() => setDropping(entry)}
                  showAdder={shared}
                />
              ))}
            </ul>
          ) : (
            <StateShell
              art={<Chocolates />}
              title="Every cup empty"
              hint={
                list.canAdd
                  ? "You never know what you're gonna get until you put something in. A list can hold a title you have never archived."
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
            open={!!dropping}
            busy={busy}
            title={`Take ${dropping?.title ?? "this"} off the list?`}
            body={
              mine
                ? "It leaves this list only. Your archive, your score and your history are untouched."
                : "It leaves the list for everyone who can see it. Nobody's archive is touched."
            }
            confirmLabel="Remove"
            onCancel={() => setDropping(null)}
            onConfirm={() => {
              if (!dropping) return;
              void run(
                () => api.lists.removeTitle(list.id, dropping.tmdbKey),
                () => {
                  setDropping(null);
                  reload();
                },
              );
            }}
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
 * One title in the list, wearing the archive's own card treatment so a poster means the
 * same thing on every page of the app.
 *
 * It links into your archive when you have the row and sits there quietly when you do
 * not — a list can hold a film you have never filed, and the caption says so rather than
 * leaving a poster that looks clickable and isn't.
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
  const adder = showAdder ? entry.addedBy : null;

  const art = (
    <Poster
      path={entry.posterPath}
      title={entry.title}
      label
      className={`w-full rounded-sm border border-line-soft shadow-frame inset-ring-1 inset-ring-ink/6 transition-colors duration-300 ease-soft ${
        entry.itemId
          ? "group-hover:border-line group-hover:[&_img]:scale-[1.03] group-focus-visible:ring-2 group-focus-visible:ring-accent/50 motion-reduce:group-hover:[&_img]:scale-100"
          : ""
      }`}
    />
  );

  return (
    <li className="group relative">
      {entry.itemId ? (
        <Link
          to={titlePath(entry.type, entry.itemId)}
          className="block outline-none"
          aria-label={`${entry.title}, in your archive`}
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
          aria-label={`Remove ${entry.title} from this list`}
          className="absolute top-1.5 right-1.5 grid size-7 cursor-pointer place-items-center rounded-[6px] border border-line-soft/70 bg-canvas/80 text-ink-3 opacity-0 backdrop-blur-md transition-[opacity,color,border-color] duration-150 ease-out group-hover:opacity-100 hover:border-line hover:text-danger focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50 max-sm:opacity-100"
        >
          <LuX size={14} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}

      <p className="mt-2.5 truncate text-[13.5px] leading-[1.35] font-medium tracking-[-0.014em] text-ink-2 transition-colors duration-300 ease-soft group-hover:text-ink">
        {entry.title}
      </p>

      <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[11px] leading-none">
        <span className="flex-none tabular-nums text-ink-2">{entry.year ?? "—"}</span>
        <span aria-hidden="true" className="h-2.5 w-px flex-none bg-ink-3/35" />
        <span className="flex-none text-ink-3">{entry.type === "show" ? "Series" : "Film"}</span>
      </p>

      {/* The two things only this page knows, and they are not the same kind of thing: who
          picked it is a person, and whether you have filed it is a state. The row is always
          drawn, empty or not, so every tile in a row ends level. */}
      <div className="mt-2 flex min-h-5.5 flex-wrap items-center gap-x-2 gap-y-1.5">
        {adder && (
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[11.5px] text-ink-3">
            <Avatar
              name={adder.name}
              handle={adder.handle}
              src={adder.avatarUrl}
              size={16}
              className="shadow-none"
            />
            <span className="truncate">@{adder.handle}</span>
          </span>
        )}

        {!entry.itemId && (
          <span className="inline-flex flex-none items-center rounded-[4px] border border-dashed border-line px-1.5 py-0.5 text-[10.5px] leading-none text-ink-3">
            Not archived
          </span>
        )}
      </div>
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
