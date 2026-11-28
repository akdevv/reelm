import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { FcGoogle } from "react-icons/fc";
import { SiGithub } from "react-icons/si";
import { LuEye, LuEyeOff, LuLock, LuTriangleAlert } from "react-icons/lu";

import AuthShell from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";
import { useApi } from "@/lib/use-api";

const REASONS: Record<string, string> = {
  denied: "Sign-in was cancelled. Nothing was shared.",
  state: "That link went stale. Try again.",
  github: "GitHub didn't answer. Try again in a moment.",
  google: "Google didn't answer. Try again in a moment.",
  "google-off": "Google sign-in isn't set up on this server yet.",
  "github-off": "GitHub sign-in isn't set up on this server yet.",
  "email-password":
    "That email already has a password here. Sign in with it, then connect Google or GitHub from Settings.",
};

/** Boxed, unlike the ruled fields in dialogs: this is a form, and it should look like one. */
const FIELD =
  "h-11 w-full rounded-sm border border-line bg-canvas/50 px-3.5 text-[14px] text-ink outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-ink-3/70 focus:border-ink-3 focus-visible:ring-2 focus-visible:ring-accent/25 light:bg-surface";

type Mode = "signin" | "signup" | "forgot";

/**
 * Three ways in, one card. The two providers lead because they are one tap and need no
 * password to remember; the form is under them for everyone who would rather not hand
 * reelm to a big account.
 *
 * Signing in and signing up are the same card with a different headline and one extra
 * field, rather than two pages: the person deciding which one they are should not have
 * to navigate to find out.
 */
export default function Login() {
  const [params, setParams] = useSearchParams();
  const asked = params.get("mode");
  const mode: Mode = asked === "signup" || asked === "forgot" ? asked : "signin";
  // Unknown until it answers, and then only what this server actually has switched on.
  const { data: config } = useApi((signal) => api.auth.config(signal), []);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const error = params.get("error");
  const redirected = error ? (REASONS[error] ?? REASONS.github) : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const alert = problem ?? redirected;

  const switchMode = (next: Mode) => {
    setProblem(null);
    setSentTo(null);
    setParams(next === "signin" ? {} : { mode: next }, { replace: true });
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
      const { redirect } =
        mode === "signup"
          ? await api.auth.signup({ email, password, name: name.trim() || undefined })
          : await api.auth.login({ email, password });
      // A full load, not a route change: the session is a cookie the app reads at boot,
      // and the redirect may be the MCP consent page, which is not part of the app.
      window.location.assign(redirect);
    } catch (cause) {
      setProblem(
        cause instanceof ApiRequestError && cause.status !== 0
          ? cause.message
          : "Couldn't reach reelm. Check your connection.",
      );
      setBusy(false);
    }
  };

  const forgot = mode === "forgot";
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
    forgot: {
      title: "Reset your password",
      lead: "Forgot it",
      tail: "",
      sub: "Enter the email you sign in with and we'll send a link to choose a new password.",
    },
  }[mode];

  return (
    <AuthShell>
      <title>{`${copy.title} | Reelm.`}</title>

      <h1
        key={mode}
        className="group -ml-0.5 font-display text-[38px] leading-[0.95] tracking-[-0.02em] text-ink max-sm:text-[32px]"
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

      <p className="mt-2.5 animate-[rise_620ms_var(--ease-out)_200ms_backwards] text-[14px] leading-relaxed text-ink-2">
        {copy.sub}
      </p>

      {alert && (
        <p
          role="alert"
          className="mt-6 flex animate-[rise_400ms_var(--ease-out)_backwards] items-start gap-2.5 rounded-sm border border-danger/25 bg-danger/10 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2"
        >
          <LuTriangleAlert
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            className="mt-0.5 flex-none text-danger"
          />
          {alert}
        </p>
      )}

      {!forgot && (
        <>
          <div className="mt-7 flex animate-[rise_620ms_var(--ease-out)_280ms_backwards] flex-col gap-2.5">
            {/* Hidden only once the server says it's off: before it answers, the button
                is the likelier truth, and popping it in late would shift the card. */}
            {config?.google !== false && (
              <Button asChild variant="secondary" size="lg" className="w-full">
                <a href={api.auth.googleUrl}>
                  <FcGoogle size={17} aria-hidden="true" />
                  Continue with Google
                </a>
              </Button>
            )}
            {config?.github !== false && (
              <Button asChild variant="secondary" size="lg" className="w-full">
                <a href={api.auth.githubUrl}>
                  <SiGithub size={16} aria-hidden="true" />
                  Continue with GitHub
                </a>
              </Button>
            )}
          </div>

          <div
            aria-hidden="true"
            className="my-6 flex animate-[rise_620ms_var(--ease-out)_320ms_backwards] items-center gap-3 font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase"
          >
            <span className="h-px flex-1 bg-line-soft" />
            or with email
            <span className="h-px flex-1 bg-line-soft" />
          </div>
        </>
      )}

      {forgot && sentTo ? (
        <p
          role="status"
          className="mt-7 rounded-sm border border-line-soft bg-canvas/40 px-4 py-3.5 text-[13.5px] leading-relaxed text-ink-2"
        >
          If <span className="text-ink">{sentTo}</span> has a password on Reelm, a reset link is on
          its way. It works for an hour. Check spam if it doesn't turn up.
        </p>
      ) : (
        <form
          onSubmit={submit}
          className={`flex animate-[rise_620ms_var(--ease-out)_360ms_backwards] flex-col gap-2.5 ${forgot ? "mt-7" : ""}`}
        >
          {mode === "signup" && (
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name (optional)"
              aria-label="Name"
              autoComplete="name"
              maxLength={80}
              className={FIELD}
            />
          )}

          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            aria-label="Email"
            autoComplete="email"
            className={FIELD}
          />

          {!forgot && (
            <div className="relative">
              <input
                type={reveal ? "text" : "password"}
                required
                minLength={mode === "signup" ? 8 : undefined}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === "signup" ? "Password, 8 or more characters" : "Password"}
                aria-label="Password"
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
          )}

          {mode === "signin" && config?.mail && (
            <button
              type="button"
              onClick={() => switchMode("forgot")}
              className="-mt-0.5 cursor-pointer self-end text-[12.5px] text-ink-3 outline-none transition-colors duration-150 hover:text-ink focus-visible:text-ink"
            >
              Forgot password?
            </button>
          )}

          <Button type="submit" size="lg" disabled={busy} className="mt-1.5 w-full">
            {busy
              ? { signup: "Creating your archive…", signin: "Signing in…", forgot: "Sending…" }[
                  mode
                ]
              : { signup: "Create account", signin: "Sign in", forgot: "Send reset link" }[mode]}
          </Button>
        </form>
      )}

      <p className="mt-5 animate-[rise_620ms_var(--ease-out)_400ms_backwards] text-center text-[13px] text-ink-3">
        {mode === "signup"
          ? "Already have an archive? "
          : forgot
            ? "Remembered it? "
            : "New to reelm? "}
        <button
          type="button"
          onClick={() => switchMode(mode === "signin" ? "signup" : "signin")}
          className="cursor-pointer text-ink-2 underline decoration-line underline-offset-4 outline-none transition-colors duration-150 hover:text-ink hover:decoration-ink-3 focus-visible:text-ink"
        >
          {mode === "signin" ? "Create an account" : "Sign in"}
        </button>
      </p>

      {!forgot && (
        <p className="mt-6 flex animate-[rise_620ms_var(--ease-out)_440ms_backwards] items-center justify-center gap-2 text-[12px] text-ink-3">
          <LuLock size={12} strokeWidth={2} aria-hidden="true" className="mt-px flex-none" />
          Google and GitHub share your name, email and picture. Nothing else.
        </p>
      )}
    </AuthShell>
  );
}
