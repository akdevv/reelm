import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { FcGoogle } from "react-icons/fc";
import { LuKeyRound } from "react-icons/lu";
import { SiGithub } from "react-icons/si";

import ConfirmDialog from "@/components/common/confirm-dialog";
import Dialog, { DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api, ApiRequestError, type Provider } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const NAMES: Record<Provider, string> = { github: "GitHub", google: "Google" };

const RETURNED: Record<string, string> = {
  "verify-expired": "That confirmation link has expired or was already used. Send a new one below.",
  "github-taken": "That GitHub account is already signed in to a different reelm archive.",
  "google-taken": "That Google account is already signed in to a different reelm archive.",
};

const FIELD =
  "h-10 w-full rounded-sm border border-line bg-canvas/50 px-3 text-[13.5px] text-ink outline-none transition-colors duration-150 ease-out placeholder:text-ink-3/70 focus:border-ink-3 light:bg-surface";

/**
 * The ways back into this account, each with the one control that makes sense for it.
 *
 * The last one left cannot be removed — the API refuses too, but a button that is
 * guaranteed to fail should not be offered — so with a single method its row says so
 * instead of showing Disconnect.
 */
export default function SignInMethods() {
  const [params, setParams] = useSearchParams();
  const [stamp, setStamp] = useState(0);
  const [removing, setRemoving] = useState<Provider | "password" | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const { data } = useApi((signal) => api.auth.methods(signal), [stamp]);
  const { data: config } = useApi((signal) => api.auth.config(signal), []);
  const [confirm, setConfirm] = useState<"idle" | "sending" | "sent">("idle");
  const verifiedNow = params.get("verified") === "1";

  const sendConfirm = async () => {
    setConfirm("sending");
    try {
      await api.auth.sendVerify();
      setConfirm("sent");
    } catch (cause) {
      setProblem(cause instanceof ApiRequestError ? cause.message : "Couldn't send it.");
      setConfirm("idle");
    }
  };
  const count = data ? Number(data.github) + Number(data.google) + Number(!!data.password) : 0;
  const returned = params.get("error");
  const banner = problem ?? (returned ? RETURNED[returned] : null);

  const remove = async () => {
    if (!removing) return;
    setBusy(true);
    try {
      if (removing === "password") await api.auth.removePassword();
      else await api.auth.unlink(removing);
      setStamp((n) => n + 1);
      setRemoving(null);
    } catch (cause) {
      setProblem(cause instanceof ApiRequestError ? cause.message : "Something went wrong.");
      setRemoving(null);
    } finally {
      setBusy(false);
    }
  };

  // A provider this server hasn't set up has nothing to connect to. One you're already
  // connected to still shows, so it can be disconnected.
  const provider = (id: Provider, icon: ReactNode) =>
    config && !config[id] && !data?.[id] ? null : (
      <Row
        icon={icon}
        label={NAMES[id]}
        detail={data ? (data[id] ? "Connected" : "Not connected") : null}
      >
        {!data ? null : data[id] ? (
          count > 1 && (
            <Button variant="outline" size="sm" onClick={() => setRemoving(id)}>
              Disconnect
            </Button>
          )
        ) : (
          <Button asChild variant="outline" size="sm">
            <a href={api.auth.linkUrl(id)}>Connect</a>
          </Button>
        )}
      </Row>
    );

  return (
    <Section title="Sign-in methods">
      {banner && (
        <p
          role="alert"
          className="mt-4 flex items-start justify-between gap-3 rounded-sm border border-danger/25 bg-danger/10 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2"
        >
          {banner}
          <button
            type="button"
            onClick={() => {
              setProblem(null);
              if (returned) setParams({}, { replace: true });
            }}
            className="flex-none cursor-pointer text-[12px] text-ink-3 hover:text-ink"
          >
            Dismiss
          </button>
        </p>
      )}

      {verifiedNow && (
        <p
          role="status"
          className="mt-4 rounded-sm border border-accent/25 bg-accent/10 px-3.5 py-3 text-[13px] text-ink-2"
        >
          Email confirmed. You can reset your password by email now.
        </p>
      )}

      <dl className="mt-4 border-t border-line-soft">
        {provider("google", <FcGoogle size={14} aria-hidden="true" />)}
        {provider("github", <SiGithub size={13} aria-hidden="true" className="text-ink-3" />)}

        <Row
          icon={<LuKeyRound size={13} aria-hidden="true" className="text-ink-3" />}
          label="Password"
          detail={data ? (data.password?.email ?? "Not set") : null}
          badge={
            data?.password && !data.password.verified && config?.mail ? (
              confirm === "sent" ? (
                <span className="text-[11.5px] text-ink-3">Link sent, check your inbox</span>
              ) : (
                <button
                  type="button"
                  disabled={confirm === "sending"}
                  onClick={() => void sendConfirm()}
                  className="cursor-pointer text-[11.5px] text-accent-text underline decoration-accent/40 underline-offset-2 hover:decoration-accent disabled:opacity-60"
                >
                  {confirm === "sending" ? "Sending…" : "Unconfirmed · send link"}
                </button>
              )
            ) : null
          }
        >
          {data && (
            <span className="flex items-center gap-2">
              {data.password && count > 1 && (
                <Button variant="ghost" size="sm" onClick={() => setRemoving("password")}>
                  Remove
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                {data.password ? "Change" : "Set a password"}
              </Button>
            </span>
          )}
        </Row>
      </dl>

      {count === 1 && (
        <p className="mt-3 text-[12.5px] text-ink-3">
          Add a second way in before removing this one, so you never get locked out.
        </p>
      )}

      {/* Keyed on the address so it starts from the current one, not the first one seen. */}
      <PasswordDialog
        key={data?.password?.email ?? "none"}
        open={editing}
        hasPassword={!!data?.password}
        email={data?.password?.email ?? ""}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          setStamp((n) => n + 1);
        }}
      />

      <ConfirmDialog
        open={removing !== null}
        title={
          removing === "password"
            ? "Remove your password?"
            : `Disconnect ${removing ? NAMES[removing] : ""}?`
        }
        body="You won't be able to sign in this way until you add it again. Your archive isn't touched."
        confirmLabel={removing === "password" ? "Remove" : "Disconnect"}
        busyLabel="Saving…"
        busy={busy}
        onConfirm={() => void remove()}
        onCancel={() => setRemoving(null)}
      />
    </Section>
  );
}

function Row({
  icon,
  label,
  detail,
  badge,
  children,
}: {
  icon: ReactNode;
  label: string;
  detail: string | null;
  /** A second line of state under the detail, like an unconfirmed address. */
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-4 border-b border-line-soft py-2.5">
      <dt className="flex min-w-0 items-center gap-3">
        <span className="grid size-7 flex-none place-items-center rounded-sm bg-raised">
          {icon}
        </span>
        <span className="min-w-0">
          <span className="block text-[13.5px] text-ink">{label}</span>
          {detail === null ? (
            <Skeleton className="mt-1 h-3 w-16" />
          ) : (
            <span className="block truncate text-[12px] text-ink-3">{detail}</span>
          )}
          {badge && <span className="mt-0.5 block">{badge}</span>}
        </span>
      </dt>
      <dd className="flex flex-none justify-end">{children}</dd>
    </div>
  );
}

function PasswordDialog({
  open,
  hasPassword,
  email: initialEmail,
  onClose,
  onSaved,
}: {
  open: boolean;
  hasPassword: boolean;
  email: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setEmail(initialEmail);
    setCurrent("");
    setPassword("");
    setError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.auth.setPassword({
        password,
        current: hasPassword ? current : undefined,
        // Blank means "the address my GitHub or Google account gave you".
        email: email.trim() || undefined,
      });
      reset();
      onSaved();
    } catch (cause) {
      setError(cause instanceof ApiRequestError ? cause.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const title = hasPassword ? "Change password" : "Set a password";

  return (
    <Dialog open={open} onClose={close} label={title} className="w-104">
      <DialogHeader title={title} busy={busy} onClose={close} />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="flex flex-col gap-3 px-5 pt-5 pb-5"
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] text-ink-3">Sign-in email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={hasPassword ? "" : "The one on your Google or GitHub account"}
            autoComplete="email"
            className={FIELD}
          />
        </label>

        {hasPassword && (
          <label className="flex flex-col gap-1.5">
            <span className="text-[12.5px] text-ink-3">Current password</span>
            <input
              type="password"
              required
              value={current}
              onChange={(event) => setCurrent(event.target.value)}
              autoComplete="current-password"
              className={FIELD}
            />
          </label>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-[12.5px] text-ink-3">
            {hasPassword ? "New password" : "Password"}
          </span>
          <input
            type="password"
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="8 or more characters"
            autoComplete="new-password"
            className={FIELD}
          />
        </label>

        {error && <p className="font-mono text-[11.5px] text-danger">{error}</p>}

        {/* Lets Enter submit from any field; the visible buttons live in the footer. */}
        <button type="submit" hidden />
      </form>

      <DialogFooter>
        <Button variant="ghost" size="sm" disabled={busy} onClick={close}>
          Cancel
        </Button>
        <Button size="sm" disabled={busy || password.length < 8} onClick={() => void save()}>
          {busy ? "Saving…" : "Save password"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
