import { LuRotateCw } from "react-icons/lu";

import LostSignal from "@/components/common/illustrations/lost-signal";
import StateShell from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The fetch failed, so we know nothing — never say the archive is empty from here. */
export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StateShell art={<LostSignal />} title="Lost the signal" hint={message}>
      <Button variant="secondary" onClick={onRetry}>
        <LuRotateCw size={14} aria-hidden="true" />
        Try again
      </Button>
    </StateShell>
  );
}
