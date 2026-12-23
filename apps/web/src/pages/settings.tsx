import { useRef, useState, type ReactNode } from "react";
import { LuDownload, LuLogOut, LuMoon, LuSun, LuUpload } from "react-icons/lu";

import ConfirmDialog from "@/components/common/confirm-dialog";
import PageTitle from "@/components/common/page-title";
import { AUTH_FIELD } from "@/components/layout/auth-field";
import { centreOf, setTheme, useTheme } from "@/lib/theme";
import Connections from "@/components/profile/connections";
import SignInMethods from "@/components/profile/sign-in-methods";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";
import { api } from "@/lib/api";
import { useImport } from "@/lib/use-import";
import { useSession } from "@/lib/use-session";

/** Settings: appearance, connected apps, your data, sign-in methods and account. */
export default function Settings() {
  const { user, signOut } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const { job, start } = useImport();
  const importing = job?.phase === "rows" || job?.phase === "art";
  const [deleting, setDeleting] = useState<"ask" | "busy" | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<"ask" | "busy" | null>(null);

  const deleteAccount = async () => {
    setDeleting("busy");
    setDeleteError(null);
    try {
      await api.auth.deleteAccount();
      // A full page load, so nothing of the old session stays in memory.
      window.location.assign("/");
    } catch {
      setDeleting(null);
      setDeleteError(
        "For safety this needs a fresh sign-in. Log out, sign back in, and try again.",
      );
    }
  };

  return (
    <section className="mx-auto max-w-xl">
      <title>Settings · Reelm</title>
      <meta
        name="description"
        content="Your account, sign-in methods, connected apps and data export."
      />

      <PageTitle>Settings</PageTitle>

      <div className="sm:mt-10">
        <Section title="Appearance">
          <dl className="mt-4 border-t border-line-soft">
            <Row label="Theme">
              <ThemePicker />
            </Row>
          </dl>
        </Section>
      </div>

      <div className="mt-12 max-sm:mt-10">
        <Connections />
      </div>

      <div className="mt-12 max-sm:mt-10">
        <Section title="Your data">
          <dl className="mt-4 border-t border-line-soft">
            <Row label="Export">
              <span className="flex items-center gap-2">
                {(["json", "csv"] as const).map((format) => (
                  <Button key={format} asChild variant="outline" size="sm">
                    <a href={api.data.exportUrl(format)} download>
                      <LuDownload size={13} aria-hidden="true" />
                      {format.toUpperCase()}
                    </a>
                  </Button>
                ))}
              </span>
            </Row>

            <Row label="Import">
              <Button
                variant="outline"
                size="sm"
                disabled={importing}
                onClick={() => fileRef.current?.click()}
              >
                <LuUpload size={13} aria-hidden="true" />
                {importing ? "Importing…" : "Choose a file"}
              </Button>
            </Row>
          </dl>

          <p className="mt-3 text-[12.5px] text-ink-3">
            Titles you already have are updated, never added twice. You can close the tab while it
            runs. If you cancel, you have 15 minutes to pick it up where it stopped.
          </p>

          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            className="hidden"
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (chosen) start(chosen);
            }}
          />
        </Section>
      </div>

      <div className="mt-12 max-sm:mt-10">
        <SignInMethods />
      </div>

      <div className="mt-12 max-sm:mt-10">
        <Section title="Account">
          <dl className="mt-4 border-t border-line-soft">
            <Row label="Handle">
              {user ? (
                <span className="font-mono text-[12.5px] text-ink">@{user.handle}</span>
              ) : (
                <Skeleton className="h-3.5 w-20" />
              )}
            </Row>

            <Row label="Session">
              <Button variant="outline" size="sm" onClick={() => setLeaving("ask")}>
                <LuLogOut size={13} aria-hidden="true" />
                Log out
              </Button>
            </Row>

            <Row label="Delete account">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeleting("ask")}
                className="text-danger hover:border-danger/40"
              >
                Delete account
              </Button>
            </Row>
          </dl>

          {deleteError && (
            <Alert
              className="mt-4"
              action={{ label: "Dismiss", onClick: () => setDeleteError(null) }}
            >
              {deleteError}
            </Alert>
          )}
        </Section>

        <ConfirmDialog
          open={leaving !== null}
          title="Log out of Reelm?"
          body="You'll need to sign in again on this device to get back to your archive."
          confirmLabel="Log out"
          busyLabel="Logging out…"
          busy={leaving === "busy"}
          onConfirm={() => {
            setLeaving("busy");
            void signOut();
          }}
          onCancel={() => setLeaving(null)}
        />

        <DeleteAccountDialog
          open={deleting !== null}
          busy={deleting === "busy"}
          onConfirm={() => void deleteAccount()}
          onCancel={() => setDeleting(null)}
        />
      </div>
    </section>
  );
}

function ThemePicker() {
  const theme = useTheme();
  return (
    <div
      role="group"
      aria-label="Theme"
      className="grid h-9 grid-cols-2 rounded-full border border-line-soft bg-raised p-0.5"
    >
      {(["light", "dark"] as const).map((mode) => {
        const active = theme === mode;
        const Icon = mode === "light" ? LuSun : LuMoon;
        return (
          <Button
            key={mode}
            variant="ghost"
            size="sm"
            aria-pressed={active}
            onClick={(e) => setTheme(mode, centreOf(e))}
            className={cn(
              "h-full gap-1.5 rounded-full px-3",
              active ? "bg-surface text-ink shadow-sm hover:bg-surface" : "text-ink-3",
            )}
          >
            <Icon size={14} aria-hidden="true" />
            {mode === "light" ? "Light" : "Dark"}
          </Button>
        );
      })}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-6 border-b border-line-soft py-2.5">
      <dt className="text-[13.5px] text-ink-2">{label}</dt>
      <dd className="flex min-w-0 flex-none justify-end">{children}</dd>
    </div>
  );
}

const PHRASE = "delete my account";

/**
 * The one action with no undo: type the phrase to enable the button (case and spaces
 * ignored).
 */
function DeleteAccountDialog({
  open,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [typed, setTyped] = useState("");
  const ready = typed.trim().toLowerCase() === PHRASE && !busy;
  const close = () => {
    setTyped("");
    onCancel();
  };

  return (
    <Dialog open={open} onClose={close} label="Delete your account" className="w-[420px]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (ready) onConfirm();
        }}
      >
        <div className="p-5">
          <h2 className="text-[15px] font-medium tracking-[-0.01em] text-ink">
            Delete your account?
          </h2>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-3 max-sm:text-sm max-sm:text-ink-2">
            Your archive, lists, friendships and connected apps go with it, and there is no undo.
            Export first if you want a copy.
          </p>

          <label className="mt-5 flex flex-col gap-2">
            <span className="text-[12.5px] text-ink-2">
              Type <span className="font-mono text-ink">{PHRASE}</span> to confirm
            </span>
            <input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              disabled={busy}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder={PHRASE}
              className={AUTH_FIELD}
            />
          </label>
        </div>

        <div className="flex items-center gap-2 border-t border-line-soft px-4 py-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={close}
            className="ml-auto max-sm:h-11 max-sm:flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="danger"
            size="sm"
            disabled={!ready}
            className="max-sm:h-11 max-sm:flex-1"
          >
            {busy ? "Deleting…" : "Delete account"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
