import { useEffect, useState } from "react";
import type { List, ListInput } from "@reelm/shared";
import { LuLock, LuUserPlus, LuUsers } from "react-icons/lu";

import Dialog, { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import FieldLabel from "@/components/ui/label";
import Tile from "@/components/ui/tile";

/** Who a list is for, as one choice: `visibility` and `open` only combine three ways. */
const REACH = [
  {
    id: "private" as const,
    icon: <LuLock size={14} strokeWidth={2} />,
    label: "Private",
    hint: "Only you can open it.",
    input: { visibility: "private", open: false },
  },
  {
    id: "friends" as const,
    icon: <LuUsers size={14} strokeWidth={2} />,
    label: "Friends",
    hint: "Your accepted friends can see it.",
    input: { visibility: "friends", open: false },
  },
  {
    id: "open" as const,
    icon: <LuUserPlus size={14} strokeWidth={2} />,
    label: "Shared",
    hint: "Friends can add titles. Only you can rename or delete it.",
    input: { visibility: "friends", open: true },
  },
];

type Reach = (typeof REACH)[number]["id"];

const reachOf = (list?: List | null): Reach =>
  list?.visibility === "friends" ? (list.open ? "open" : "friends") : "private";

const FIELD =
  "w-full border-b border-line-soft bg-transparent pb-2 text-ink outline-none transition-colors duration-150 ease-out placeholder:text-ink-3/70 focus:border-ink-3";

/** Make a list, or edit one you own. */
export default function ListDialog({
  open,
  list,
  busy,
  error,
  onClose,
  onSave,
}: {
  open: boolean;
  /** The list being edited; absent for a new one. */
  list?: List | null;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSave: (input: ListInput) => void;
}) {
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [reach, setReach] = useState<Reach>("private");

  // Reopening on a different list resets the fields.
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
    <Dialog
      sheet
      handle
      open={open}
      onClose={onClose}
      label={list ? "Edit list" : "New list"}
      className="w-118"
    >
      <DialogClose floating disabled={busy} onClick={onClose} />

      <div className="flex flex-col gap-6 px-6 pt-6 pb-6 max-sm:px-5 max-sm:pt-4">
        <div className="flex flex-col gap-3 pr-10 max-sm:pr-0">
          <input
            autoFocus
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && submit()}
            placeholder="Name this list"
            aria-label="List name"
            className={`${FIELD} font-display text-[32px] leading-tight tracking-[-0.015em] placeholder:text-ink-3/45 max-sm:text-[30px]`}
          />
          <textarea
            value={note}
            rows={2}
            maxLength={400}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What it is for. Optional."
            aria-label="Note"
            className={`${FIELD} resize-none text-[14px] leading-relaxed`}
          />
        </div>

        <div>
          <FieldLabel>Who it is for</FieldLabel>
          <div role="group" aria-label="Who it is for" className="flex gap-2">
            {REACH.map((option) => (
              <Tile
                key={option.id}
                on={reach === option.id}
                disabled={busy}
                onClick={() => setReach(option.id)}
              >
                {option.icon}
                {option.label}
              </Tile>
            ))}
          </div>
          <p className="mt-2.5 text-[12.5px] leading-snug text-ink-3">
            {REACH.find((option) => option.id === reach)?.hint}
          </p>
        </div>

        {error && <p className="font-mono text-[11.5px] text-danger">{error}</p>}
      </div>

      <DialogFooter>
        <Button
          variant="ghost"
          size="sm"
          disabled={busy}
          onClick={onClose}
          className="max-sm:h-11 max-sm:flex-1"
        >
          Cancel
        </Button>
        <Button
          size="sm"
          disabled={busy || !name.trim()}
          onClick={submit}
          className="max-sm:h-11 max-sm:flex-1"
        >
          {busy ? "Saving…" : list ? "Save changes" : "Create list"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
