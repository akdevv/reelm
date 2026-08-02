import type { ReactNode } from "react";

import {
  LuClapperboard,
  LuFilterX,
  LuPlus,
  LuRotateCw,
  LuSearchX,
  LuTriangleAlert,
} from "react-icons/lu";

import { Button } from "@/components/ui/button";

type Props =
  | { kind: "empty"; onAdd: () => void }
  | { kind: "no-matches"; onClear: () => void }
  | { kind: "error"; message: string; onRetry: () => void };

/** Every dead end gets the same shape: a mark, what happened, and one way out. */
export default function EmptyState(props: Props) {
  if (props.kind === "error")
    return (
      <Shell
        icon={<LuTriangleAlert size={26} strokeWidth={1.6} className="text-danger" />}
        title="Couldn't load the archive"
        hint={props.message}
      >
        <Button variant="secondary" onClick={props.onRetry}>
          <LuRotateCw size={14} aria-hidden="true" />
          Try again
        </Button>
      </Shell>
    );

  if (props.kind === "no-matches")
    return (
      <Shell
        icon={<LuSearchX size={26} strokeWidth={1.6} className="text-ink-3" />}
        title="No matches"
        hint="Nothing in the archive answers to that. Drop a filter and see what comes back."
      >
        <Button variant="secondary" onClick={props.onClear}>
          <LuFilterX size={14} aria-hidden="true" />
          Clear all
        </Button>
      </Shell>
    );

  return (
    <Shell
      cue
      icon={<LuClapperboard size={26} strokeWidth={1.6} className="text-ink-3" />}
      title="Nothing on the reel"
      hint="Add the first film or show, and the archive starts keeping score."
    >
      <Button onClick={props.onAdd}>
        <LuPlus size={14} strokeWidth={2.6} aria-hidden="true" />
        Add title
        <kbd className="hidden font-mono text-[11px] opacity-50 sm:inline">⌘K</kbd>
      </Button>
    </Shell>
  );
}

/**
 * One blank 35mm frame. `cue` lights the burn in the corner — the mark a
 * projectionist watches for, and Tyler Durden's only screen credit.
 */
function FilmFrame({ cue }: { cue?: boolean }) {
  return (
    <svg viewBox="0 0 132 104" className="w-33" aria-hidden="true">
      <rect
        x="2.5"
        y="8.5"
        width="127"
        height="87"
        rx="7.5"
        fill="var(--color-surface)"
        stroke="var(--color-line-soft)"
      />

      {[12, 36, 60, 84, 108].map((x) => (
        <g key={x} fill="var(--color-canvas)">
          <rect x={x} y="13" width="12" height="8" rx="2.5" />
          <rect x={x} y="83" width="12" height="8" rx="2.5" />
        </g>
      ))}

      <rect
        x="12"
        y="27"
        width="108"
        height="50"
        rx="4"
        fill="var(--color-canvas)"
        stroke="var(--color-line-soft)"
      />

      {cue && (
        <circle
          cx="107"
          cy="37"
          r="4.5"
          fill="none"
          stroke="var(--color-accent-text)"
          strokeWidth="1.5"
          opacity="0"
          className="animate-[cue-burn_9s_linear_infinite] motion-reduce:animate-none motion-reduce:opacity-70"
        >
          <title>Cigarette burn. Cue mark, in the industry. Time to change reels.</title>
        </circle>
      )}
    </svg>
  );
}

function Shell({
  icon,
  title,
  hint,
  cue,
  children,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  cue?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      role="status"
      className="mx-auto my-24 flex max-w-[42ch] animate-[rise_320ms_var(--ease-out)_backwards] flex-col items-center text-center"
    >
      {/* The inner frame is dead centre of the svg, so the icon just centres too. */}
      <div className="relative grid place-items-center">
        <FilmFrame cue={cue} />
        <span className="absolute" aria-hidden="true">
          {icon}
        </span>
      </div>

      <p className="mt-6 font-display text-3xl leading-tight text-ink">
        {title}
        <span className="text-accent-text">.</span>
      </p>

      <p className="mt-2 text-[14px] leading-relaxed text-balance text-ink-2">{hint}</p>

      <div className="mt-6">{children}</div>
    </div>
  );
}
