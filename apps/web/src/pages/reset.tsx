import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { LuArrowRight, LuEye, LuEyeOff } from "react-icons/lu";

import { AUTH_FIELD as FIELD } from "@/components/layout/auth-field";
import AuthShell from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";

/**
 * Where the reset email lands: set a new password, then sign in. Laid out like the
 * sign-in page.
 */
export default function Reset() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string | null>(
    token ? null : "This page needs the link from your reset email.",
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !token) return;
    setBusy(true);
    setProblem(null);
    try {
      await api.auth.resetPassword(token, password);
      setDone(true);
    } catch (cause) {
      setProblem(cause instanceof ApiRequestError ? cause.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <title>Reset password · Reelm</title>

      <h1
        key={done ? "done" : "form"}
        className="group -ml-0.5 font-display text-[38px] leading-[0.95] tracking-[-0.02em] text-ink max-sm:text-[32px]"
      >
        <span className="inline-block animate-[unveil_760ms_var(--ease-out)_120ms_backwards]">
          {done ? "All set" : "A new password"}
          <span className="inline-block text-accent-text transition-transform duration-300 ease-out group-hover:scale-125 motion-reduce:transition-none">
            .
          </span>
        </span>
      </h1>

      <p className="mt-2.5 animate-[rise_620ms_var(--ease-out)_200ms_backwards] text-[14px] leading-relaxed text-pretty text-ink-2">
        {done
          ? "Your new password is saved, and every device was signed out."
          : "Once it's saved, every device is signed out. Sign in again with the new one."}
      </p>

      {problem && <Alert className="mt-6">{problem}</Alert>}

      {done ? (
        <div role="status" className="mt-8 animate-[rise_620ms_var(--ease-out)_280ms_backwards]">
          <Button asChild size="lg" className="group/button w-full">
            <Link to="/login">
              Sign in
              <LuArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform duration-200 ease-out group-hover/button:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </Button>
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="mt-8 flex animate-[rise_620ms_var(--ease-out)_280ms_backwards] flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-password" className="text-[12.5px] text-ink-2">
              New password
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={reveal ? "text" : "password"}
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                disabled={!token}
                className={`${FIELD} pr-11 disabled:cursor-not-allowed disabled:opacity-50`}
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

          <Button
            type="submit"
            size="lg"
            disabled={busy || !token}
            className="group/button mt-2 w-full"
          >
            {busy ? "Saving…" : "Save password"}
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

      {!done && (
        <p className="mt-6 animate-[rise_620ms_var(--ease-out)_400ms_backwards] text-center text-[13px] text-ink-3">
          Link expired?{" "}
          <Link
            to="/login?mode=forgot"
            className="text-ink-2 underline decoration-line underline-offset-4 outline-none transition-colors duration-150 hover:text-ink hover:decoration-ink-3 focus-visible:text-ink"
          >
            Send a new one
          </Link>
        </p>
      )}
    </AuthShell>
  );
}
