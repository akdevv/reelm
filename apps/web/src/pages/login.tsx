import { useSearchParams } from "react-router";
import { SiGithub } from "react-icons/si";
import { LuLock, LuTriangleAlert } from "react-icons/lu";

import AuthShell from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

const REASONS: Record<string, string> = {
  denied: "Sign-in was cancelled. Nothing was shared.",
  state: "That link went stale. Try again.",
  github: "GitHub didn't answer. Try again in a moment.",
};

export default function Login() {
  const [params] = useSearchParams();
  const error = params.get("error");
  const reason = error ? (REASONS[error] ?? REASONS.github) : null;

  return (
    <AuthShell>
      <title>Sign in | Reelm.</title>

      <h1 className="group -ml-0.5 font-display text-[38px] leading-[0.95] tracking-[-0.02em] text-ink max-sm:text-[32px]">
        <span className="inline-block animate-[unveil_760ms_var(--ease-out)_120ms_backwards]">
          Welcome{" "}
          <span className="whitespace-nowrap">
            back
            <span className="inline-block text-accent-text transition-transform duration-300 ease-out group-hover:scale-125 motion-reduce:transition-none">
              .
            </span>
          </span>
        </span>
      </h1>

      <p className="mt-2.5 animate-[rise_620ms_var(--ease-out)_200ms_backwards] text-[14px] leading-relaxed text-ink-2">
        Your archive is where you left it.
      </p>

      {reason && (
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
          {reason}
        </p>
      )}

      <Button
        asChild
        size="lg"
        className="mt-7 w-full animate-[rise_620ms_var(--ease-out)_280ms_backwards]"
      >
        <a href={api.auth.githubUrl}>
          <SiGithub size={16} aria-hidden="true" />
          Continue with GitHub
        </a>
      </Button>

      <p className="mt-4 flex animate-[rise_620ms_var(--ease-out)_360ms_backwards] items-center gap-2 text-[12px] text-ink-3">
        <LuLock size={12} strokeWidth={2} aria-hidden="true" className="mt-px flex-none" />
        Reads your public profile. Nothing else.
      </p>
    </AuthShell>
  );
}
