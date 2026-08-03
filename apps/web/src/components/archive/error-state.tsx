import { LuRotateCw } from "react-icons/lu";

import StateShell from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";

/** The fetch failed, so we know nothing — never say the archive is empty from here. */
export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <StateShell art={<LostSignal />} title="Lost the signal" hint={message}>
      <Button variant="secondary" onClick={onRetry}>
        <LuRotateCw size={14} aria-hidden="true" />
        Try again
      </Button>
    </StateShell>
  );
}

/** The dish is still pointed and still transmitting; the signal is what gave out. */
function LostSignal() {
  return (
    <svg
      viewBox="0 0 200 140"
      className="w-45 max-w-full"
      role="img"
      aria-label="A dish antenna transmitting, its outermost wave broken into three pieces"
    >
      {/* Mast and foot stay upright; only the dish tilts */}
      <g
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <rect x="65.1" y="77" width="5" height="39" rx="2.5" />
        <rect x="51.9" y="113" width="31.5" height="7" rx="3.5" />
      </g>

      {/* One tilt for the dish and everything it aims: bowl, boom, waves */}
      <g transform="translate(66 78) rotate(55)">
        {/* Bowl is a circular segment: arc for the face, chord across the mouth */}
        <path
          d="M-38-22A46.1 46.1 0 0 0 38-22Z"
          fill="var(--color-raised)"
          stroke="var(--color-ink-3)"
          strokeOpacity="0.6"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* One boom to the feed horn, nothing else to cross the mouth */}
        <path
          d="M0-2 0-40"
          fill="none"
          stroke="var(--color-ink-3)"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cy="-42" r="3.6" fill="var(--color-accent)" />

        {/* Waves share one centre; the outer one leaves in pieces */}
        <g fill="none" strokeWidth="2.4" strokeLinecap="round">
          <path d="M-8-52.2A13 13 0 0 1 8-52.2" stroke="var(--color-ink-2)" />
          <path
            d="M-14.8-60.9A24 24 0 0 1 14.8-60.9"
            stroke="var(--color-ink-2)"
            strokeOpacity="0.5"
          />
          <g
            stroke="var(--color-danger)"
            className="animate-[signal-drop_3s_var(--ease-soft)_infinite] motion-reduce:animate-none"
          >
            <path d="M-21.5-69.6A35 35 0 0 1-12-74.9" />
            <path d="M-5.5-76.6A35 35 0 0 1 5.5-76.6" />
            <path d="M12-74.9A35 35 0 0 1 21.5-69.6" />
          </g>
        </g>
      </g>

      {/* Pivot last, so it caps the joint between mast and bowl */}
      <circle
        cx="67.6"
        cy="76.9"
        r="5"
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2"
      />
    </svg>
  );
}
