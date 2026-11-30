import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { LuTriangleAlert } from "react-icons/lu";

import AuthShell from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { api, ApiRequestError } from "@/lib/api";

const FIELD =
  "h-11 w-full rounded-sm border border-line bg-canvas/50 px-3.5 text-[14px] text-ink outline-none transition-[border-color,box-shadow] duration-150 ease-out placeholder:text-ink-3/70 focus:border-ink-3 focus-visible:ring-2 focus-visible:ring-accent/25 light:bg-surface";

/** Where the reset email lands: one field, and then you're in. */
export default function Reset() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(
    token ? null : "This page needs the link from your reset email.",
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !token) return;
    setBusy(true);
    setProblem(null);
    try {
      const { redirect } = await api.auth.resetPassword(token, password);
      // A full load: the reset signed you in with a fresh session cookie.
      window.location.assign(redirect);
    } catch (cause) {
      setProblem(cause instanceof ApiRequestError ? cause.message : "Something went wrong.");
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <title>Choose a new password | Reelm.</title>
      <h1 className="font-display text-[36px] leading-[0.95] tracking-[-0.02em] text-ink max-sm:text-[30px]">
        A new password<span className="text-accent-text">.</span>
      </h1>
      <p className="mt-2.5 text-[14px] leading-relaxed text-ink-2">
        Once it's saved, you'll be signed in here and signed out everywhere else.
      </p>

      {problem && (
        <p
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-sm border border-danger/25 bg-danger/10 px-3.5 py-3 text-[13px] leading-relaxed text-ink-2"
        >
          <LuTriangleAlert
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            className="mt-0.5 flex-none text-danger"
          />
          {problem}
        </p>
      )}

      <form onSubmit={submit} className="mt-7 flex flex-col gap-2.5">
        <input
          type="password"
          required
          minLength={8}
          maxLength={128}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="New password, 8 or more characters"
          aria-label="New password"
          autoComplete="new-password"
          className={FIELD}
        />
        <Button type="submit" size="lg" disabled={busy || !token} className="mt-1.5 w-full">
          {busy ? "Saving…" : "Save and sign in"}
        </Button>
      </form>

      <p className="mt-5 text-center text-[13px] text-ink-3">
        Link expired?{" "}
        <Link
          to="/login?mode=forgot"
          className="text-ink-2 underline decoration-line underline-offset-4 hover:text-ink"
        >
          Send a new one
        </Link>
      </p>
    </AuthShell>
  );
}
