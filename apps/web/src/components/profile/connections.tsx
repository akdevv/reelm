import { useState } from "react";
import type { Connection } from "@reelm/shared";

import { LuCheck, LuCopy } from "react-icons/lu";
import { toast } from "sonner";

import ConfirmDialog from "@/components/common/confirm-dialog";
import { markFor } from "@/components/profile/client-icon";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/** The MCP endpoint, on the app's own origin. */
const MCP_URL = `${window.location.origin}/mcp`;

const when = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/**
 * Apps connected to your archive. The API reads the session only, so this is always your
 * own list.
 */
export default function Connections() {
  const [stamp, setStamp] = useState(0);
  const [pending, setPending] = useState<Connection | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data, loading } = useApi((signal) => api.connections.list(signal), [stamp]);

  const copy = async () => {
    await navigator.clipboard.writeText(MCP_URL);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const disconnect = async () => {
    if (!pending) return;
    setBusy(true);
    try {
      await api.connections.disconnect(pending.id);
      toast.success(`Disconnected ${pending.name}`);
      setPending(null);
      setStamp((n) => n + 1);
    } catch {
      toast.error(`Couldn't disconnect ${pending.name}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Connected apps">
      <dl className="mt-4 border-t border-line-soft">
        {loading && !data ? (
          <div className="flex min-h-14 items-center gap-3 border-b border-line-soft py-2.5">
            <Skeleton className="size-7 rounded-sm" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        ) : data?.length ? (
          data.map((app) => (
            <div
              key={app.id}
              className="flex min-h-14 items-center justify-between gap-4 border-b border-line-soft py-2.5"
            >
              <dt className="flex min-w-0 items-center gap-3">
                <Logo app={app} />
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] text-ink">{app.name}</span>
                  <span className="block text-[12px] text-ink-3">
                    Since {when(app.connectedAt)}
                  </span>
                </span>
              </dt>
              <dd className="flex-none">
                <Button variant="outline" size="sm" onClick={() => setPending(app)}>
                  Disconnect
                </Button>
              </dd>
            </div>
          ))
        ) : (
          <div className="flex min-h-14 items-center border-b border-line-soft py-2.5">
            <p className="text-[13.5px] text-ink-3">Nothing has access yet.</p>
          </div>
        )}
      </dl>

      {/* The whole field is the copy button. */}
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={copied ? "Address copied" : `Copy ${MCP_URL}`}
        className="group mt-4 flex w-full cursor-pointer items-center gap-3 rounded-sm bg-raised px-3 py-2.5 text-left outline-none transition-[background-color,transform] duration-150 ease-out hover:bg-line/45 focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.995]"
      >
        <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink-2 transition-colors duration-150 ease-out group-hover:text-ink">
          {MCP_URL}
        </code>

        <span
          aria-hidden="true"
          className="flex flex-none items-center gap-1.5 text-[12px] text-ink-3 transition-colors duration-150 ease-out group-hover:text-ink"
        >
          {copied ? <LuCheck size={13} className="text-accent-text" /> : <LuCopy size={13} />}
          {copied ? "Copied" : "Copy"}
        </span>
      </button>

      <p className="mt-3 text-[12.5px] text-ink-3">
        Add it as a custom connector in Claude, ChatGPT or any MCP client.
      </p>

      <ConfirmDialog
        open={pending !== null}
        title={`Disconnect ${pending?.name ?? ""}?`}
        body={
          <>
            It loses access straight away. Titles it filed stay where they are, and you can connect
            it again whenever you like.
          </>
        }
        confirmLabel="Disconnect"
        busyLabel="Disconnecting…"
        busy={busy}
        onConfirm={() => void disconnect()}
        onCancel={() => setPending(null)}
      />
    </Section>
  );
}

/** A client's icon: its own logo, else a known brand mark, else its initial. */
function Logo({ app }: { app: Connection }) {
  const [failed, setFailed] = useState(false);
  const mark = markFor(app.name);

  if (app.logoUri && !failed) {
    return (
      <img
        src={app.logoUri}
        alt=""
        width={28}
        height={28}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="size-7 flex-none rounded-sm object-cover"
      />
    );
  }

  return (
    <span className="grid size-7 flex-none place-items-center rounded-sm bg-raised text-[12px] font-medium text-ink-2">
      {/* Drawn in ink, not brand colours. */}
      {mark ? (
        <span className="text-ink">{mark}</span>
      ) : (
        app.name.trim().charAt(0).toUpperCase() || "?"
      )}
    </span>
  );
}
