import { useState } from "react";
import type { ListRow } from "@reelm/shared";
import { LuCheck, LuLock, LuPlus, LuUsers } from "react-icons/lu";

import Dialog, { DialogHeader } from "@/components/ui/dialog";
import Skeleton from "@/components/ui/skeleton";
import Spinner from "@/components/ui/spinner";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { Button } from "@/components/ui/button";

/**
 * Add the current title to one of your lists. Lists that already hold it say so instead
 * of disappearing.
 */
export default function AddToListDialog({
  open,
  tmdbKey,
  title,
  onClose,
}: {
  open: boolean;
  tmdbKey: string;
  title: string;
  onClose: () => void;
}) {
  const [stamp, setStamp] = useState(0);
  const [busy, setBusy] = useState<number | null>(null);
  const [added, setAdded] = useState<number[]>([]);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Only fetch while open.
  const { data, loading } = useApi(
    (signal) => (open ? api.lists.all(undefined, signal) : Promise.resolve([])),
    [open, stamp],
  );
  const lists = data ?? [];

  const close = () => {
    setAdded([]);
    setCreating(false);
    setName("");
    setErrorMessage(null);
    onClose();
  };

  const add = async (list: ListRow) => {
    if (busy !== null) return;
    setBusy(list.id);
    setErrorMessage(null);
    try {
      await api.lists.add(list.id, tmdbKey);
      setAdded((ids) => [...ids, list.id]);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "could not add to that list");
    } finally {
      setBusy(null);
    }
  };

  /** A list made here gets this title straight away. */
  const create = async () => {
    const clean = name.trim();
    if (!clean || busy !== null) return;
    setBusy(-1);
    setErrorMessage(null);
    try {
      const list = await api.lists.create({ name: clean });
      await api.lists.add(list.id, tmdbKey);
      setAdded((ids) => [...ids, list.id]);
      setName("");
      setCreating(false);
      setStamp((n) => n + 1);
    } catch (cause) {
      setErrorMessage(cause instanceof Error ? cause.message : "could not make that list");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onClose={close} label="Add to a list" className="w-110">
      <DialogHeader title={`Add ${title} to…`} onClose={close} />

      <div className="max-h-[min(56vh,440px)] overflow-y-auto p-2 scrollbar-thin">
        {loading && !data ? (
          <div className="space-y-2 p-1">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-11 rounded-sm" />
            ))}
          </div>
        ) : lists.length ? (
          <ul>
            {lists.map((list) => {
              const done = added.includes(list.id);

              return (
                <li key={list.id}>
                  <button
                    type="button"
                    disabled={busy !== null || done}
                    onClick={() => void add(list)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-sm px-2.5 py-2.5 text-left outline-none transition-colors duration-100 ease-out hover:bg-raised focus-visible:bg-raised disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <span className="flex-none text-ink-3">
                      {list.visibility === "friends" ? (
                        <LuUsers size={14} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <LuLock size={14} strokeWidth={2} aria-hidden="true" />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] text-ink">{list.name}</span>
                      <span className="font-mono text-[11px] text-ink-3">
                        {list.count} {list.count === 1 ? "title" : "titles"}
                      </span>
                    </span>

                    {busy === list.id ? (
                      <Spinner className="size-3.5 flex-none" />
                    ) : done ? (
                      <span className="flex flex-none items-center gap-1.5 font-mono text-[11px] text-accent-text">
                        <LuCheck size={13} strokeWidth={2.4} aria-hidden="true" />
                        Added
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-[13px] text-ink-3">
            No lists yet. Make the first one below.
          </p>
        )}
      </div>

      <div className="border-t border-line-soft p-2">
        {creating ? (
          <div className="flex items-center gap-2 px-1 py-1">
            <input
              autoFocus
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void create();
                if (event.key === "Escape") setCreating(false);
              }}
              placeholder="Name the list…"
              className="h-9 min-w-0 flex-1 rounded-sm border border-line-soft bg-canvas px-2.5 text-[14px] text-ink outline-none transition-colors duration-150 ease-out placeholder:text-ink-3 focus:border-ink-3"
            />
            <Button
              size="sm"
              disabled={!name.trim() || busy !== null}
              onClick={() => void create()}
            >
              {busy === -1 ? "Making…" : "Make"}
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-2.5 py-2.5 text-[13.5px] text-ink-2 outline-none transition-colors duration-100 ease-out hover:bg-raised hover:text-ink focus-visible:bg-raised"
          >
            <LuPlus size={14} strokeWidth={2.2} aria-hidden="true" />
            New list with this title
          </button>
        )}

        {errorMessage && (
          <p className="px-2 pt-1.5 pb-1 font-mono text-[11.5px] text-danger">{errorMessage}</p>
        )}
      </div>
    </Dialog>
  );
}
