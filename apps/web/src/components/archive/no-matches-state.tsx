import { LuFilterX } from "react-icons/lu";

import StateShell from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The archive has things in it — this particular query just isn't one of them. */
export default function NoMatchesState({ onClear }: { onClear: () => void }) {
  return (
    <StateShell
      art={<Funnel />}
      title="Nothing got through"
      hint="The filters caught every last title. Drop one and see what comes back."
    >
      <Button variant="secondary" onClick={onClear}>
        <LuFilterX size={14} aria-hidden="true" />
        Clear all
      </Button>
    </StateShell>
  );
}

/** Titles go in the top; the line underneath is where results would have landed. */
function Funnel() {
  return (
    <svg
      viewBox="0 0 200 140"
      className="w-45 max-w-full"
      role="img"
      aria-label="Titles dropping into a filter funnel, with nothing landing below it"
    >
      <defs>
        <clipPath id="funnel-mouth">
          <ellipse cx="100" cy="40" rx="48" ry="11" />
        </clipPath>
      </defs>

      {/* Still falling: the archive's own 2:3 card, outlined so it reads against the page */}
      <rect
        x="70"
        y="8"
        width="10"
        height="14"
        rx="2"
        transform="rotate(-18 75 15)"
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="1.4"
      />

      {/* The cone narrows almost to a point before the spout picks up, so the taper reads as a V */}
      <path
        d="M52 40 93 90v25q0 3 3 3h8q3 0 3-3V90l36-50A48 11 0 0 1 52 40Z"
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* The mouth is a hole: darker than the body, with the lip inside it */}
      <ellipse
        cx="100"
        cy="40"
        rx="48"
        ry="11"
        fill="var(--color-canvas)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2.4"
      />
      <ellipse
        cx="100"
        cy="40"
        rx="41"
        ry="8.5"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth="1.5"
      />

      {/* One title already gone in, clipped by the rim so it reads as below it */}
      <g clipPath="url(#funnel-mouth)">
        <rect
          x="95"
          y="31"
          width="10"
          height="15"
          rx="2"
          transform="rotate(9 100 38.5)"
          fill="var(--color-accent)"
        />
      </g>

      {/* Where results would land */}
      <path
        d="M64 131H136"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth="2"
        strokeDasharray="4.5 4.5"
      />
    </svg>
  );
}
