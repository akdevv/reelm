import { useEffect, useState } from "react";
import type { List, ListInput, ListVisibility } from "@reelm/shared";
import { LuLock, LuUsers } from "react-icons/lu";

import Dialog, { DialogFooter, DialogHeader } from "@/components/ui/dialog";
import FieldLabel from "@/components/ui/label";
import Tile from "@/components/ui/tile";
import { Button } from "@/components/ui/button";

const FIELD =
  "w-full rounded-sm border border-line-soft bg-canvas px-3 py-2 text-[14px] text-ink outline-none transition-colors duration-150 ease-out placeholder:text-ink-3 focus:border-ink-3";

const SCOPES = [
  { value: "private" as const, label: "Only me", icon: <LuLock size={13} strokeWidth={2} /> },
  { value: "friends" as const, label: "Friends", icon: <LuUsers size={13} strokeWidth={2} /> },
];

/**
 * Make a list, or change one you own.
 *
 * Two questions, and the second only exists once the first is answered: who can read it,
 * and — if that is more than you — whether they can add to it. Nesting them keeps a
 * private list from carrying a switch that would do nothing.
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
  const [visibility, setVisibility] = useState<ListVisibility>("private");
  const [shared, setShared] = useState(false);

  // Reopening on a different list has to forget the last one's answers.
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(list?.name ?? "");
    setNote(list?.note ?? "");
    setVisibility(list?.visibility ?? "private");
    setShared(list?.open ?? false);
  }, [open, list]);

  const submit = () => {
    if (!name.trim() || busy) return;
    onSave({
      name: name.trim(),
      note: note.trim() || null,
      visibility,
      open: visibility === "friends" && shared,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} label={list ? "Edit list" : "New list"} className="w-120">
      <DialogHeader title={list ? "Edit list" : "New list"} busy={busy} onClose={onClose} />

      <div className="flex flex-col gap-5 px-5 py-5 max-sm:px-4">
        <div>
          <FieldLabel>Name</FieldLabel>
          <input
            autoFocus
            value={name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && submit()}
            placeholder="Comfort films"
            className={FIELD}
          />
        </div>

        <div>
          <FieldLabel>Note</FieldLabel>
          <textarea
            value={note}
            rows={2}
            maxLength={400}
            onChange={(event) => setNote(event.target.value)}
            placeholder="What this list is for. Optional."
            className={`resize-none ${FIELD}`}
          />
        </div>

        <div>
          <FieldLabel>Who can see it</FieldLabel>
          <div className="grid grid-cols-2 gap-2">
            {SCOPES.map((scope) => (
              <Tile
                key={scope.value}
                on={visibility === scope.value}
                onClick={() => setVisibility(scope.value)}
              >
                {scope.icon}
                {scope.label}
              </Tile>
            ))}
          </div>
        </div>

        {/* Only a list somebody else can read can be one they add to. */}
        {visibility === "friends" && (
          <label className="flex cursor-pointer items-start gap-3 rounded-sm border border-line-soft px-3 py-2.5 transition-colors duration-150 ease-out hover:border-line">
            <input
              type="checkbox"
              checked={shared}
              onChange={(event) => setShared(event.target.checked)}
              className="mt-0.5 size-4 flex-none accent-accent"
            />
            <span className="min-w-0">
              <span className="block text-[13.5px] text-ink">Friends can add titles</span>
              <span className="mt-0.5 block text-[12px] text-ink-3">
                They can take back their own additions. Renaming and deleting stay with you.
              </span>
            </span>
          </label>
        )}

        {error && <p className="font-mono text-[11.5px] text-danger">{error}</p>}
      </div>

      <DialogFooter>
        <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" disabled={busy || !name.trim()} onClick={submit}>
          {busy ? "Saving…" : list ? "Save" : "Create list"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
