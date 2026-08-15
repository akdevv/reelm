import { LuFilterX } from "react-icons/lu";

import Funnel from "@/components/common/illustrations/funnel";
import StateShell from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The archive has things in it — this particular query just isn't one of them. */
export default function NoMatchesState({ onClear }: { onClear: () => void }) {
  return (
    <StateShell
      art={<Funnel />}
      title="Nothing got through"
      hint="The filters caught every last title. Drop one and see what comes back."
    >
      <Button variant="secondary" onClick={onClear}>
        <LuFilterX size={14} aria-hidden="true" />
        Clear all
      </Button>
    </StateShell>
  );
}
