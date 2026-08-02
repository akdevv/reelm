import { LuPlus } from "react-icons/lu";

import StateShell from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The archive has nothing in it at all — not a filter result, actually nothing. */
export default function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <StateShell
      art={<Wilson />}
      title="Nothing but horizon"
      hint="Add the first film or show. Wilson keeps terrible notes."
    >
      <Button onClick={onAdd}>
        <LuPlus size={14} strokeWidth={2.6} aria-hidden="true" />
        Add title
        <kbd className="hidden font-mono text-[11px] opacity-50 sm:inline">⌘K</kbd>
      </Button>
    </StateShell>
  );
}

function Wilson() {
  return (
    <svg
      viewBox="0 0 200 134"
      className="w-45 max-w-full"
      role="img"
      aria-label="A volleyball with a handprint face, alone on a horizon"
    >
      <defs>
        {/* Contact pool: tight under the ball, gone by the edges */}
        <radialGradient id="pool">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.24" />
          <stop offset="60%" stopColor="var(--color-accent)" stopOpacity="0.07" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>

        {/* The horizon fades out instead of stopping */}
        <linearGradient id="horizon" x1="0" x2="1">
          <stop offset="0%" stopColor="var(--color-line)" stopOpacity="0" />
          <stop offset="30%" stopColor="var(--color-line)" stopOpacity="1" />
          <stop offset="70%" stopColor="var(--color-line)" stopOpacity="1" />
          <stop offset="100%" stopColor="var(--color-line)" stopOpacity="0" />
        </linearGradient>

        {/* The lit side of the ball catches a little of the accent */}
        <radialGradient id="warm" cx="0.34" cy="0.26" r="0.7">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>

        {/* The far side falls back to the page, which is what makes it round */}
        <radialGradient id="shade" cx="0.72" cy="0.8" r="0.85">
          <stop offset="0%" stopColor="var(--color-canvas)" stopOpacity="0.85" />
          <stop offset="65%" stopColor="var(--color-canvas)" stopOpacity="0.3" />
          <stop offset="100%" stopColor="var(--color-canvas)" stopOpacity="0" />
        </radialGradient>

        <clipPath id="ball">
          <circle cx="100" cy="70" r="46" />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="126" rx="34" ry="5.5" fill="url(#pool)" />
      <path d="M26 126h148" stroke="url(#horizon)" strokeWidth="1.25" />

      {/* Body, outline, then panel seams and a highlight trimmed to the edge */}
      <circle cx="100" cy="70" r="46" fill="var(--color-raised)" />
      <circle cx="100" cy="70" r="46" fill="url(#shade)" />
      <circle cx="100" cy="70" r="46" fill="url(#warm)" />
      <circle cx="100" cy="70" r="46" fill="none" stroke="var(--color-line)" strokeWidth="1.6" />
      <path
        d="M70 42C78 32 92 26 106 26"
        clipPath="url(#ball)"
        fill="none"
        stroke="var(--color-ink)"
        strokeOpacity="0.07"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <g
        clipPath="url(#ball)"
        stroke="var(--color-line)"
        strokeWidth="1.4"
        fill="none"
        strokeLinecap="round"
      >
        <path d="M64 118C52 98 52 42 64 22" />
        <path d="M76 124C64 102 64 38 76 16" />
        <path d="M136 118c12-20 12-76 0-96" />
        <path d="M124 124c12-22 12-86 0-108" />
      </g>
      {/* Five smeared fingers, the palm, then the face carved back out */}
      <g transform="translate(100 70) scale(0.6) translate(-100 -72)">
        <g stroke="var(--color-accent)" strokeLinecap="round" fill="none">
          <path d="M79 62 68 40" strokeWidth="9" />
          <path d="M88 56 82 30" strokeWidth="9.5" />
          <path d="M99 54 100 26" strokeWidth="10" />
          <path d="M110 56 117 30" strokeWidth="9.5" />
          <path d="M120 62 131 42" strokeWidth="9" />
        </g>
        <path
          d="M76 66c4-8 44-8 48 0 5 9 4 24-2 30-7 7-37 7-44 0-6-6-7-21-2-30Z"
          fill="var(--color-accent)"
        />

        {/* Carved back to the page, so the ball stays see-through */}
        <g fill="var(--color-canvas)">
          <ellipse cx="89" cy="76" rx="4" ry="5.5" transform="rotate(-8 89 76)" />
          <ellipse cx="111" cy="74" rx="4" ry="5.5" transform="rotate(6 111 74)" />
        </g>
        <path
          d="M88 90c5 4 15 5 22 1"
          stroke="var(--color-canvas)"
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}
