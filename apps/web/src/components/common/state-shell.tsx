import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/** Every dead end gets the same shape: a mark, what happened, and one way out. */
export default function StateShell({
  art,
  title,
  hint,
  children,
  className,
}: {
  art: ReactNode;
  title: string;
  hint: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "mx-auto my-24 flex max-w-[42ch] animate-[rise_320ms_var(--ease-out)_backwards] flex-col items-center text-center",
        className,
      )}
    >
      {art}

      <p className="mt-4 font-display text-3xl leading-tight text-ink">
        {title}
        <span className="text-accent-text">.</span>
      </p>

      <p className="mt-2 text-[14px] leading-relaxed text-balance text-ink-2">{hint}</p>

      <div className="mt-6">{children}</div>
    </div>
  );
}

/** A plain badge for states without their own illustration. */
export function Badge({ icon }: { icon: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="grid size-14 place-items-center rounded-md border border-line-soft bg-surface text-ink-3"
    >
      {icon}
    </span>
  );
}
