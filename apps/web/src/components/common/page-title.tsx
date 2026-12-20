import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

export default function PageTitle({
  children,
  action,
  className,
}: {
  children: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "mb-7 flex items-baseline justify-between gap-4 max-sm:items-center max-sm:pt-[env(safe-area-inset-top)]",
        className,
      )}
    >
      <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
        {children}
        <span className="text-accent-text">.</span>
      </h1>
      {action && <div className="flex max-sm:-my-0.5">{action}</div>}
    </header>
  );
}
