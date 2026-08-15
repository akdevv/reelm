import { LuPlus } from "react-icons/lu";

import Wilson from "@/components/common/illustrations/wilson";
import StateShell from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The archive has nothing in it at all — not a filter result, actually nothing. */
export default function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <StateShell
      art={<Wilson />}
      title="Nothing but horizon"
      hint="Add the first film or show. Wilson keeps terrible notes."
    >
      <Button onClick={onAdd}>
        <LuPlus size={14} strokeWidth={2.6} aria-hidden="true" />
        Add title
        <kbd className="hidden font-mono text-[11px] opacity-50 sm:inline">⌘K</kbd>
      </Button>
    </StateShell>
  );
}
