import { LuFilterX, LuSearchX } from "react-icons/lu";

import StateShell, { Badge } from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The archive has things in it — this particular query just isn't one of them. */
export default function NoMatchesState({ onClear }: { onClear: () => void }) {
  return (
    <StateShell
      art={<Badge icon={<LuSearchX size={20} strokeWidth={1.8} />} />}
      title="No matches"
      hint="Nothing in the archive answers to that. Drop a filter and see what comes back."
    >
      <Button variant="secondary" onClick={onClear}>
        <LuFilterX size={14} aria-hidden="true" />
        Clear all
      </Button>
    </StateShell>
  );
}
