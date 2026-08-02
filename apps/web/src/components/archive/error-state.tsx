import { LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import StateShell, { Badge } from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The fetch failed, so we know nothing — never say the archive is empty from here. */
export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StateShell
      art={<Badge icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />} />}
      title="Couldn't load the archive"
      hint={message}
    >
      <Button variant="secondary" onClick={onRetry}>
        <LuRotateCw size={14} aria-hidden="true" />
        Try again
      </Button>
    </StateShell>
  );
}
