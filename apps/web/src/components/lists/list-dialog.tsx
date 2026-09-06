import { useEffect, useState } from "react";
import type { List, ListInput } from "@reelm/shared";
import { LuLock, LuUserPlus, LuUsers } from "react-icons/lu";

import Dialog, { DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * Who a list is for, as one question with three answers.
 *
 * It was two — a scope, then a checkbox that only existed for one of the scopes — which
 * is a shape the data never had: `visibility` and `open` only ever combine three ways.
 * Asking once means no control appears, disappears, or sits there doing nothing.
 */
const REACH = [
  {
    id: "private" as const,
    icon: <LuLock size={14} strokeWidth={2} />,
    label: "Only me",
    hint: "Nobody else can open it.",
    input: { visibility: "private", open: false },
  },
  {
    id: "friends" as const,
    icon: <LuUsers size={14} strokeWidth={2} />,
    label: "Friends can read",
    hint: "Everyone you have accepted sees it.",
    input: { visibility: "friends", open: false },
  },
  {
    id: "open" as const,
    icon: <LuUserPlus size={14} strokeWidth={2} />,
    label: "Friends can add",
    hint: "They add titles; only you can rename or delete.",
    input: { visibility: "friends", open: true },
  },
];

type Reach = (typeof REACH)[number]["id"];

const reachOf = (list?: List | null): Reach =>
  list?.visibility === "friends" ? (list.open ? "open" : "friends") : "private";

/** A ruled field, not a boxed one: the dialog is a page of writing, not a form to fill. */
const FIELD =
  "w-full border-b border-line-soft bg-transparent pb-2 text-ink outline-none transition-colors duration-150 ease-out placeholder:text-ink-3/70 focus:border-ink-3";

/**
 * Make a list, or change one you own.
 *
 * Its name is the loudest thing in the box, set in the display face, because that is the
 * one decision that survives everything else.
 */
export default function ListDialog({
  open,
  list,
  busy,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  /** The list being edited, or nothing when this is a new one. */
  list?: List | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: ListInput) => void;
}) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [reach, setReach] = useState<Reach>("private");

  // Reopening on a different list has to forget the last one's answers.
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(list?.name ?? "");
    setNote(list?.note ?? "");
    setReach(reachOf(list));
  }, [open, list]);

  const submit = () => {
    const clean = name.trim();
    if (!clean || busy) return;
    const chosen = REACH.find((option) => option.id === reach) ?? REACH[0];
    onSave({ name: clean, note: note.trim() || null, ...chosen.input });
  };

  return (
    <Dialog open={open} onClose={onClose} label={list ? "Edit list" : "New list"} className="w-118">
      <DialogHeader title={list ? "Edit list" : "New list"} busy={busy} onClose={onClose} />

      <div className="flex flex-col gap-6 px-6 pt-5 pb-6 max-sm:px-5">
        <div className="flex flex-col gap-3.5">
          {/* The name carries the page's own voice — you are naming a thing, not filling a
              field, and it is the only decision here that cannot be changed by a toggle. */}
          <input
            autoFocus
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && submit()}
            placeholder="Name this list"
            aria-label="List name"
            className={`${FIELD} font-display text-[26px] leading-tight placeholder:text-ink-3/45`}
          />

          <textarea
            value={note}
            rows={2}
            maxLength={400}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What it is for. Optional."
            aria-label="Note"
            className={`${FIELD} resize-none text-[13.5px] leading-relaxed`}
          />
        </div>

        <fieldset>
          <legend className="mb-2.5 text-[12.5px] text-ink-3">Who it is for</legend>

          {/* One bordered group with hairlines between, rather than three outlined cards:
              the choice is one object, and the picked row is the only thing that lights. */}
          <div
            role="radiogroup"
            aria-label="Who it is for"
            className="divide-y divide-line-soft overflow-hidden rounded-sm border border-line-soft"
          >
            {REACH.map((option) => {
              const on = reach === option.id;

              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setReach(option.id)}
                  className={`group flex w-full cursor-pointer items-center gap-3.5 px-3.5 py-3 text-left outline-none transition-colors duration-150 ease-out focus-visible:bg-raised focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-inset motion-reduce:transition-none ${
                    on ? "bg-raised/70" : "hover:bg-raised/35"
                  }`}
                >
                  <span
                    className={`flex-none transition-colors duration-150 ease-out ${on ? "text-ink-2" : "text-ink-3"}`}
                  >
                    {option.icon}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-[13.5px] leading-tight transition-colors duration-150 ease-out ${on ? "text-ink" : "text-ink-2 group-hover:text-ink"}`}
                    >
                      {option.label}
                    </span>
                    <span className="mt-1 block text-[12px] leading-snug text-ink-3">
                      {option.hint}
                    </span>
                  </span>

                  {/* A real mark, not a dot: an empty ring reads as "pickable", a filled
                      one as "picked", and the accent lands on exactly one thing. */}
                  <span
                    aria-hidden="true"
                    className={`grid size-3.5 flex-none place-items-center rounded-full border transition-colors duration-150 ease-out ${
                      on ? "border-accent" : "border-line group-hover:border-ink-3"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full transition-colors duration-150 ease-out ${on ? "bg-accent" : "bg-transparent"}`}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {error && <p className="font-mono text-[11.5px] text-danger">{error}</p>}
      </div>

      <DialogFooter>
        <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" disabled={busy || !name.trim()} onClick={submit}>
          {busy ? "Saving…" : list ? "Save changes" : "Create list"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
