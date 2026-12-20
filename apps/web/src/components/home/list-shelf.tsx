import { useState } from "react";
import { useNavigate } from "react-router";
import type { ListInput, ListRow } from "@reelm/shared";
import { LuPlus } from "react-icons/lu";

import Poster from "@/components/common/poster";
import ListCard from "@/components/lists/list-card";
import ListDialog from "@/components/lists/list-dialog";
import { api } from "@/lib/api";
import { listPath } from "@/lib/paths";

/** Lists touched last. The rest are on the Lists page. */
const SHOWN = 4;

/** Each poster's resting tilt and nudge, and how far it fans out on hover. */
const FAN = [
  "-rotate-[10deg] -translate-x-5 translate-y-0.5 group-hover:-rotate-[16deg] group-hover:-translate-x-7",
  "z-10 -translate-y-1 group-hover:-translate-y-2.5",
  "rotate-[10deg] translate-x-5 translate-y-0.5 group-hover:rotate-[16deg] group-hover:translate-x-7",
];

/**
 * Your recent lists. With none yet, three of your posters fan out as a prompt to make
 * one, right here.
 */
export default function ListShelf({
  lists,
  covers = [],
}: {
  lists: ListRow[];
  /** Posters for the empty tile: titles you finished lately. */
  covers?: { path: string | null; title: string }[];
}) {
  const fan = covers.filter((c) => c.path).slice(0, 3);
  const navigate = useNavigate();
  const [making, setMaking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const recent = [...lists].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, SHOWN);

  return (
    <>
      {recent.length ? (
        <ul className="grid border-t border-line-soft lg:grid-cols-2 lg:gap-x-10">
          {recent.map((list, index) => (
            <ListCard key={list.id} list={list} mine index={index} />
          ))}
        </ul>
      ) : (
        <button
          type="button"
          onClick={() => setMaking(true)}
          className="group flex w-full cursor-pointer items-center gap-6 rounded-md border border-dashed border-line-soft px-5 py-5 text-left outline-none transition-[border-color,background-color] duration-200 ease-out hover:border-line hover:bg-raised/30 focus-visible:ring-2 focus-visible:ring-accent/50 max-sm:gap-4 max-sm:px-3"
        >
          {fan.length === 3 ? (
            <span
              aria-hidden="true"
              className="relative flex h-24 w-32 flex-none items-center justify-center max-sm:h-20 max-sm:w-26"
            >
              {fan.map((cover, i) => (
                <span
                  key={cover.path}
                  className={`absolute w-15 origin-bottom transition-[rotate,translate] duration-400 ease-drawer motion-reduce:transition-none max-sm:w-13 ${FAN[i]}`}
                >
                  <Poster
                    path={cover.path}
                    title={cover.title}
                    size="w185"
                    monogram="text-[11px]"
                    className="w-full rounded-[5px] shadow-card ring-1 ring-ink/12"
                  />
                </span>
              ))}
              <span className="absolute right-1 -bottom-1 z-20 grid size-6 place-items-center rounded-full bg-accent text-accent-ink shadow-card ring-2 ring-canvas transition-[scale] duration-200 ease-out group-hover:scale-110 motion-reduce:transition-none">
                <LuPlus size={14} strokeWidth={2.6} />
              </span>
            </span>
          ) : (
            <span className="grid size-22 flex-none place-items-center rounded-[7px] border border-dashed border-line text-ink-3 transition-[color,border-color,translate] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:border-accent/50 group-hover:text-accent-text motion-reduce:transition-none max-sm:size-18">
              <LuPlus size={22} strokeWidth={1.75} aria-hidden="true" />
            </span>
          )}
          <span className="min-w-0">
            <span className="block font-display text-[23px] leading-tight text-ink transition-colors duration-150 ease-out group-hover:text-accent-text">
              Start a list
            </span>
            <span className="mt-1.5 block text-[13px] leading-relaxed text-ink-3">
              A year's best, the comfort watches, what to get to next. Share it with friends, or let
              them add to it.
            </span>
          </span>
        </button>
      )}

      <ListDialog
        open={making}
        busy={busy}
        error={error}
        onClose={() => setMaking(false)}
        onSave={(input) => void create(input)}
      />
    </>
  );
}
