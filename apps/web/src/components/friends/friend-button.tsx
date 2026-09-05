import { useState } from "react";
import type { FriendState } from "@reelm/shared";
import { LuCheck, LuClock, LuUserPlus, LuUserX } from "react-icons/lu";

import ConfirmDialog from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

/**
 * The one control that moves a friendship, wherever it is shown — a profile, a search
 * result, a row on the friends page. It holds the state it was handed and then the state
 * the server hands back, so a list does not have to reload to look right.
 *
 * `declined` is a dead end on purpose: the request was answered, and only the person who
 * answered it can start another.
 */
export default function FriendButton({
  handle,
  state,
  size = "sm",
  onChange,
}: {
  handle: string;
  state: FriendState;
  size?: "sm" | "md";
  onChange?: (state: FriendState) => void;
}) {
  const [current, setCurrent] = useState(state);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  // The prop wins when the page reloads the list under us.
  const [seen, setSeen] = useState(state);
  if (seen !== state) {
    setSeen(state);
    setCurrent(state);
  }

  const run = async (write: () => Promise<{ state: FriendState }>) => {
    if (busy) return;
    setBusy(true);
    setFailed(null);
    try {
      const { state: next } = await write();
      setCurrent(next);
      onChange?.(next);
    } catch (cause) {
      setFailed(cause instanceof Error ? cause.message : "that didn't go through");
    } finally {
      setBusy(false);
    }
  };

  const control = () => {
    switch (current) {
      case "none":
        return (
          <Button
            size={size}
            disabled={busy}
            onClick={() => void run(() => api.friends.add(handle))}
          >
            <LuUserPlus size={13} aria-hidden="true" />
            Add friend
          </Button>
        );

      case "outgoing":
        return (
          <Button
            variant="outline"
            size={size}
            disabled={busy}
            onClick={() => void run(() => api.friends.remove(handle))}
          >
            <LuClock size={13} aria-hidden="true" />
            Requested
          </Button>
        );

      case "incoming":
        return (
          <span className="flex items-center gap-2">
            <Button
              size={size}
              disabled={busy}
              onClick={() => void run(() => api.friends.respond(handle, "accepted"))}
            >
              <LuCheck size={13} aria-hidden="true" />
              Accept
            </Button>
            <Button
              variant="ghost"
              size={size}
              disabled={busy}
              onClick={() => void run(() => api.friends.respond(handle, "declined"))}
            >
              Decline
            </Button>
          </span>
        );

      case "friends":
        return (
          <Button
            variant="secondary"
            size={size}
            disabled={busy}
            onClick={() => setConfirming(true)}
          >
            <LuCheck size={13} aria-hidden="true" />
            Friends
          </Button>
        );

      case "declined":
        return (
          <Button variant="ghost" size={size} disabled>
            <LuUserX size={13} aria-hidden="true" />
            Declined
          </Button>
        );
    }
  };

  return (
    <span className="flex flex-col items-end gap-1">
      {control()}

      {failed && <span className="font-mono text-[10.5px] text-danger">{failed}</span>}

      <ConfirmDialog
        open={confirming}
        busy={busy}
        title={`Unfriend @${handle}?`}
        body="Their archive closes to you, and yours to them. Either of you can ask again."
        confirmLabel="Unfriend"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          void run(() => api.friends.remove(handle));
        }}
      />
    </span>
  );
}
