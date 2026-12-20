import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { FcGoogle } from "react-icons/fc";
import {
  LuArrowRight,
  LuMailCheck,
  LuEye,
  LuEyeOff,
  LuLock,
  LuLogIn,
  LuUserPlus,
} from "react-icons/lu";

import { AUTH_FIELD as FIELD } from "@/components/layout/auth-field";
import AuthShell from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import Tabs from "@/components/ui/tabs";
import { api, ApiRequestError, landing } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useApi } from "@/lib/use-api";

/**
 * Better Auth error codes, appended to the login URL after a failed Google round trip.
 */
const REASONS: Record<string, string> = {
  access_denied: "Sign-in was cancelled. Nothing was shared.",
  state_mismatch: "That link went stale. Try again.",
  please_restart_the_process: "That link went stale. Try again.",
  account_not_linked:
    "That email already has an account here. Sign in with your password, then connect Google from Settings.",
  // From a confirm link that didn't work.
  token_expired: "That confirmation link has expired. Sign in and we'll send a fresh one.",
  invalid_token: "That link doesn't work anymore. Sign in and we'll send a fresh one.",
  user_not_found: "That link doesn't work anymore. Sign in and we'll send a fresh one.",
};
const FALLBACK = "Google sign-in didn't finish. Try again in a moment.";

const LABEL = "flex flex-col gap-1.5";
const LABEL_TEXT = "text-[12.5px] text-ink-2";

type Mode = "signin" | "signup" | "forgot";

/**
 * Sign in and sign up on one card: Google first, then email and password. Sign up only
 * adds a name field.
 */
export default function Login() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("mode");
  const mode: Mode = asked === "signup" || asked === "forgot" ? asked : "signin";
  // Which sign-in options this server has on; unknown until it answers.
  const { data: config } = useApi((signal) => api.auth.config(signal), []);
  const [sentTo, setSentTo] = useState<string | null>(null);
  // Read once: the cookie only changes on sign-in, which leaves this page.
  const [last] = useState(api.auth.lastMethod);
  const error = params.get("error");
  const redirected = error ? (REASONS[error.toLowerCase()] ?? FALLBACK) : null;
  // Set when an MCP client sent them here mid-consent; resumed after sign-in.
  const next = landing(params.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState<string | null>(null);

  const alert = problem ?? redirected;

  const switchMode = (to: Mode) => {
    setProblem(null);
    setSentTo(null);
    setResent("idle");
    const keep = params.get("next");
    setParams(
      { ...(to === "signin" ? {} : { mode: to }), ...(keep ? { next: keep } : {}) },
      { replace: true },
    );
  };

  const google = async () => {
    setProblem(null);
    try {
      await api.auth.google(next);
    } catch {
      setProblem(FALLBACK);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try {
      if (mode === "forgot") {
        await api.auth.forgot(email);
        setSentTo(email.trim());
        setBusy(false);
        return;
      }
      if (mode === "signup") {
        const { signedIn } = await api.auth.signup({
          email,
          password,
          name: name.trim() || undefined,
          next,
        });
        if (!signedIn) {
          // New or already taken, the answer is the same: check your inbox.
          setSentTo(email.trim());
          setBusy(false);
          return;
        }
      } else await api.auth.login({ email, password, next });
      // A full page load: the app reads the session at boot, and `next` may be the MCP
      // consent page, outside the app.
      window.location.assign(next);
    } catch (cause) {
      setProblem(
        cause instanceof ApiRequestError && cause.code === "EMAIL_NOT_VERIFIED"
          ? "Confirm your email first. We've just sent a fresh link to it."
          : cause instanceof ApiRequestError && cause.status !== 0
            ? cause.message
            : "Couldn't reach reelm. Check your connection.",
      );
      setBusy(false);
    }
  };

  /** The same request again: for an unconfirmed sign-up the server sends a fresh link. */
  const resend = async () => {
    setResent("sending");
    setProblem(null);
    try {
      if (mode === "forgot") await api.auth.forgot(email);
      else await api.auth.signup({ email, password, name: name.trim() || undefined, next });
      setResent("sent");
    } catch (cause) {
      setProblem(
        cause instanceof ApiRequestError && cause.status === 429
          ? "That's a lot of emails. Give it a minute, then try again."
          : "Couldn't send it again. Try in a moment.",
      );
      setResent("idle");
    }
  };

  const forgot = mode === "forgot";
  // Shown until the server says Google is off, so it doesn't pop in late.
  const showGoogle = !forgot && !sentTo && config?.google !== false;
  // Only on "Sign in".
  const lastUsed = mode === "signin" ? last : null;
  const lastChip = (
    <span className="inline-flex h-5 items-center rounded-full bg-accent-wash px-2.5 text-[11px] leading-none font-medium tracking-[0.01em] text-accent-text ring-1 ring-accent/15 ring-inset">
      Last used
    </span>
  );
  const copy = {
    signin: {
      title: "Sign in",
      lead: "Welcome ",
      tail: "back",
      sub: "Your archive is where you left it.",
    },
    signup: {
      title: "Create an account",
      lead: "Start your ",
      tail: "archive",
      sub: "Every film and show you've seen, in one place.",
    },
    inbox: {
      title: "Check your inbox",
      lead: "Check your ",
      tail: "inbox",
      sub: "One click on the link and your archive is open.",
    },
    forgot: {
      title: "Reset your password",
      lead: "Forgot it",
      tail: "",
      sub: "Enter the email you sign in with and we'll send a link to choose a new password.",
    },
  }[sentTo && mode === "signup" ? "inbox" : mode];

  return (
    <AuthShell compactOnMobile>
      <title>{`${copy.title} · Reelm`}</title>

      {/* Kept (empty) on the forgot view so the heading doesn't move. */}
      <div className="mb-10 flex h-10 max-sm:mb-6 animate-[rise_620ms_var(--ease-out)_backwards]">
        {!forgot && (
          <Tabs
            label="Sign in or create an account"
            value={mode === "signup" ? "signup" : "signin"}
            onChange={(next) => next !== mode && switchMode(next)}
            fill
            tall
            accent
            options={[
              { value: "signin", label: "Sign in", icon: <LuLogIn size={14} aria-hidden="true" /> },
              {
                value: "signup",
                label: "Create account",
                icon: <LuUserPlus size={14} aria-hidden="true" />,
              },
            ]}
          />
        )}
      </div>

      <h1
        key={mode}
        className="group -ml-0.5 font-display text-[38px] leading-[0.95] tracking-[-0.02em] text-ink max-sm:text-[30px]"
      >
        <span className="inline-block animate-[unveil_760ms_var(--ease-out)_120ms_backwards]">
          {copy.lead}
          <span className="whitespace-nowrap">
            {copy.tail}
            <span className="inline-block text-accent-text transition-transform duration-300 ease-out group-hover:scale-125 motion-reduce:transition-none">
              {forgot ? "?" : "."}
            </span>
          </span>
        </span>
      </h1>

      <p className="mt-2.5 animate-[rise_620ms_var(--ease-out)_200ms_backwards] text-[14px] leading-relaxed text-ink-2 max-sm:mt-1.5 max-sm:text-[13px] max-sm:text-ink-3">
        {copy.sub}
      </p>

      {alert && (
        <Alert className="mt-6 animate-[rise_400ms_var(--ease-out)_backwards]">{alert}</Alert>
      )}

      {showGoogle && (
        <div className="mt-8 animate-[rise_620ms_var(--ease-out)_280ms_backwards] max-sm:mt-5">
          <Button
            variant="secondary"
            size="lg"
            className="relative w-full"
            onClick={() => void google()}
          >
            <FcGoogle size={17} aria-hidden="true" />
            Continue with Google
            {lastUsed === "google" && <span className="absolute right-3">{lastChip}</span>}
          </Button>

          <div
            aria-hidden="true"
            className="my-6 flex items-center gap-3 text-[12px] text-ink-3 max-sm:my-3"
          >
            <span className="h-px flex-1 bg-line-soft" />
            or
            <span className="h-px flex-1 bg-line-soft" />
          </div>
        </div>
      )}

      {sentTo ? (
        <div className="mt-8 animate-[rise_500ms_var(--ease-out)_backwards]">
          <div
            role="status"
            className="flex items-start gap-3.5 rounded-md border border-line-soft bg-raised/40 p-4"
          >
            <span
              aria-hidden="true"
              className="grid size-9 flex-none place-items-center rounded-full bg-accent-wash text-accent-text"
            >
              <LuMailCheck size={17} />
            </span>
            <div className="min-w-0 text-[13.5px] leading-relaxed">
              <p className="text-ink-2">
                {forgot
                  ? "If it has a password here, a reset link is on its way to"
                  : "We sent a link to"}
              </p>
              <p className="break-all font-medium text-ink">{sentTo}</p>
              <p className="mt-2 text-[12.5px] text-ink-3">
                {forgot ? "It works for an hour." : "It works for 7 days."} Not there? Check spam.
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between text-[13px]">
            <button
              type="button"
              onClick={() => {
                setSentTo(null);
                setResent("idle");
              }}
              className="cursor-pointer text-ink-3 outline-none transition-colors duration-150 hover:text-ink focus-visible:text-ink"
            >
              Use a different email
            </button>
            <button
              type="button"
              disabled={resent !== "idle"}
              onClick={() => void resend()}
              className="cursor-pointer text-ink-2 underline decoration-line underline-offset-4 outline-none transition-colors duration-150 hover:text-ink focus-visible:text-ink disabled:cursor-default disabled:no-underline disabled:hover:text-ink-2"
            >
              {{ idle: "Send it again", sending: "Sending…", sent: "Sent again" }[resent]}
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className={cn(
            "flex animate-[rise_620ms_var(--ease-out)_360ms_backwards] flex-col gap-4 max-sm:gap-3.5",
            !showGoogle && "mt-8 max-sm:mt-5",
          )}
        >
          {mode === "signup" && (
            <label className={LABEL}>
              <span className={LABEL_TEXT}>
                Name <span className="text-ink-3">(optional)</span>
              </span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="What friends will see"
                autoComplete="name"
                maxLength={80}
                className={FIELD}
              />
            </label>
          )}

          <label className={LABEL}>
            <span className="flex items-center justify-between">
              <span className={LABEL_TEXT}>Email</span>
              {lastUsed === "email" && lastChip}
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              autoFocus={lastUsed === "email"}
              className={FIELD}
            />
          </label>

          {!forgot && (
            <div className={LABEL}>
              <span className="flex items-baseline justify-between">
                <label htmlFor="password" className={LABEL_TEXT}>
                  Password
                </label>
                {mode === "signin" && config?.mail && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="cursor-pointer text-[12.5px] text-ink-3 outline-none transition-colors duration-150 hover:text-ink focus-visible:text-ink"
                  >
                    Forgot it?
                  </button>
                )}
              </span>
              <div className="relative">
                <input
                  type={reveal ? "text" : "password"}
                  required
                  minLength={mode === "signup" ? 8 : undefined}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  id="password"
                  placeholder={mode === "signup" ? "At least 8 characters" : "Your password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  className={`${FIELD} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setReveal((on) => !on)}
                  aria-label={reveal ? "Hide password" : "Show password"}
                  aria-pressed={reveal}
                  className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-ink-3 outline-none transition-colors duration-150 hover:text-ink focus-visible:text-ink"
                >
                  {reveal ? <LuEyeOff size={15} /> : <LuEye size={15} />}
                </button>
              </div>
            </div>
          )}

          <Button type="submit" size="lg" disabled={busy} className="group/button mt-2 w-full">
            {busy
              ? { signup: "Creating your archive…", signin: "Signing in…", forgot: "Sending…" }[
                  mode
                ]
              : { signup: "Create account", signin: "Sign in", forgot: "Send reset link" }[mode]}
            {!busy && (
              <LuArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 ease-out group-hover/button:translate-x-0.5 motion-reduce:transition-none"
              />
            )}
          </Button>
        </form>
      )}

      {mode === "signup" && !sentTo && (
        <p className="mt-5 text-center text-[12.5px] leading-relaxed text-ink-3 max-sm:mt-3 max-sm:text-[11.5px] max-sm:leading-4 max-sm:text-balance">
          By creating an account you agree to the{" "}
          <Link
            to="/terms"
            className="text-ink-2 underline decoration-line underline-offset-4 hover:text-ink"
          >
            Terms
          </Link>{" "}
          and{" "}
          <Link
            to="/privacy"
            className="whitespace-nowrap text-ink-2 underline decoration-line underline-offset-4 hover:text-ink"
          >
            Privacy policy
          </Link>
          .
        </p>
      )}

      {forgot && (
        <p className="mt-6 animate-[rise_620ms_var(--ease-out)_400ms_backwards] text-center text-[13px] text-ink-3">
          Remembered it?{" "}
          <button
            type="button"
            onClick={() => switchMode("signin")}
            className="cursor-pointer text-ink-2 underline decoration-line underline-offset-4 outline-none transition-colors duration-150 hover:text-ink hover:decoration-ink-3 focus-visible:text-ink"
          >
            Sign in
          </button>
        </p>
      )}

      {showGoogle && (
        <p className="mt-8 flex animate-[rise_620ms_var(--ease-out)_440ms_backwards] items-center justify-center gap-2 border-t border-line-soft pt-5 text-[12px] text-ink-3 max-sm:hidden">
          <LuLock size={12} strokeWidth={2} aria-hidden="true" className="mt-px flex-none" />
          Google shares your name, email and picture. Nothing else.
        </p>
      )}
    </AuthShell>
  );
}
