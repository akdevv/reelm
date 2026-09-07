import { useState } from "react";
import type { Connection } from "@reelm/shared";

import { LuCheck, LuCopy } from "react-icons/lu";

import ConfirmDialog from "@/components/common/confirm-dialog";
import { markFor } from "@/components/profile/client-icon";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/** Where an MCP client is pointed. Same origin as the app, so there is nothing to configure. */
const MCP_URL = `${window.location.origin}/mcp`;

const when = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

/**
 * What is holding a key to your archive.
 *
 * Yours and only yours, wherever it is rendered: `GET /api/connections` reads the
 * session, never the `?user=` an archive read would honour, so a friend's connections
 * cannot appear here and yours cannot appear on their screen.
 *
 * Set as the same ruled rows as the rest of the page. Cards were tried and dropped: a
 * bordered tile per app made three apps look like a dashboard, and the row already says
 * everything a tile did.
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
      setPending(null);
      setStamp((n) => n + 1);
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
                {/* Outline like every other control here. As a ghost it was bare text
                    in a column of bordered buttons, which read as a link, not a switch
                    that revokes access. */}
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

      {/* Outside the list, and carrying no rule of its own. As a row it picked up a
          hairline top and bottom, which boxed a block that already has an edge and a
          fill — three separators around one field. The list's last rule is enough.

          The whole field is the button. A copy control beside a value you cannot click
          is a smaller target for no reason, and this way the address never has to be
          selected by hand. */}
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

/**
 * Three ways to draw a client, in falling order of how much it says.
 *
 * Its own logo if it registered one, since that is the mark its users know. Otherwise a
 * shipped brand mark when the name is one we recognise. Otherwise its initial, which is
 * honest about knowing nothing rather than inventing a glyph.
 */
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
      {/* Drawn in the page's own ink rather than the brand's colour: a column of five
          different corporate hues is a logo wall, not a list of what holds your key. */}
      {mark ? (
        <span className="text-ink">{mark}</span>
      ) : (
        app.name.trim().charAt(0).toUpperCase() || "?"
      )}
    </span>
  );
}
