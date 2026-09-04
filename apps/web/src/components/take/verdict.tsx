import type { ReactNode } from "react";
import { LuThumbsDown, LuThumbsUp } from "react-icons/lu";

import Tile from "@/components/ui/tile";

/**
 * Liked and didn't are opposite answers, not two settings of one dial, so the thumb swings
 * and settles when its side takes over — a gesture, not a state change. The ring behind it
 * is mounted only while the answer is on, so it plays once per press and replays when you
 * change your mind.
 */
function VerdictTile({
  on,
  down,
  disabled,
  onClick,
  children,
}: {
  on: boolean;
  /** Which way the thumb points, and therefore which way it swings. */
  down?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const Icon = down ? LuThumbsDown : LuThumbsUp;

  return (
    <Tile on={on} disabled={disabled} onClick={onClick}>
      <span className="relative grid place-items-center">
        {on && (
          <span
            aria-hidden="true"
            className="absolute size-7 animate-[verdict-ring_620ms_var(--ease-out)_forwards] rounded-full bg-accent/45"
          />
        )}

        {/* Written out in full both ways: Tailwind scans source for whole class names,
            so an interpolated one compiles to nothing at all. */}
        <Icon
          size={14}
          strokeWidth={2}
          aria-hidden="true"
          className={`relative ${
            on
              ? down
                ? "animate-[thumb-down_460ms_var(--ease-out)_forwards]"
                : "animate-[thumb-up_460ms_var(--ease-out)_forwards]"
              : `${down ? "rotate-12" : "-rotate-12"} transition-transform duration-300 ease-out motion-reduce:transition-none`
          }`}
        />
      </span>
      {children}
    </Tile>
  );
}

export default function Verdict({
  value,
  disabled,
  onChange,
}: {
  value: boolean | null;
  disabled?: boolean;
  onChange: (liked: boolean | null) => void;
}) {
  return (
    <div className="flex gap-2">
      <VerdictTile
        on={value === true}
        disabled={disabled}
        // Pressing the answer you already gave takes it back.
        onClick={() => onChange(value === true ? null : true)}
      >
        Liked it
      </VerdictTile>

      <VerdictTile
        down
        on={value === false}
        disabled={disabled}
        onClick={() => onChange(value === false ? null : false)}
      >
        Didn't
      </VerdictTile>
    </div>
  );
}
