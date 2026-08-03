import type { Status } from "@reelm/shared";
import type { ReactNode } from "react";
import { LuThumbsDown, LuThumbsUp } from "react-icons/lu";

import { STATUS_ICONS, STATUS_LABELS } from "@/components/archive/item-facts";
import { posterUrl } from "@/lib/api";

/**
 * The controls for saying what you made of something. Two places ask that question — the
 * dialog that adds a title and the one that edits your take on it — and they are the same
 * question, so they are the same controls rather than two sets that drift apart.
 */

/** The mono caption every control sits under. */
export function Label({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-3">
      <span className="font-mono text-[10px] tracking-[0.11em] text-ink-3 uppercase">
        {children}
      </span>
      {aside}
    </div>
  );
}

/**
 * Every answer is the same object: an equal tile with a mark and a word. The unselected
 * state is deliberately not faint — these are the things you came here to press, and a
 * row of near-invisible buttons makes the one that is on look like the only one there.
 */
const TILE =
  "group/tile inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[7px] border text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap outline-none transition-[color,background-color,border-color,transform] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none";

const TILE_ON = "border-accent/50 bg-accent-wash text-accent-text";
const TILE_OFF =
  "border-line bg-raised text-ink-2 hover:border-ink-3/45 hover:bg-line/35 hover:text-ink";

export function Tile({
  on,
  disabled,
  onClick,
  children,
}: {
  on: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={`${TILE} ${on ? TILE_ON : TILE_OFF}`}
    >
      {children}
    </button>
  );
}

/** Where it stands. One tile per answer this kind of title can give. */
export function StatusTiles({
  value,
  options,
  disabled,
  onChange,
}: {
  value: Status;
  options: Status[];
  disabled?: boolean;
  onChange: (status: Status) => void;
}) {
  return (
    <div role="group" aria-label="Status" className="flex gap-2">
      {options.map((status) => {
        const Icon = STATUS_ICONS[status];
        return (
          <Tile
            key={status}
            on={value === status}
            disabled={disabled}
            onClick={() => onChange(status)}
          >
            <Icon size={14} strokeWidth={2} aria-hidden="true" />
            {STATUS_LABELS[status]}
          </Tile>
        );
      })}
    </div>
  );
}

/**
 * Liked and didn't are opposite answers, not two settings of one dial, so the thumb
 * swings and settles when its side takes over — a gesture, not a state change. The ring
 * behind it is mounted only while the answer is on, so it plays once per press and
 * replays when you change your mind.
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

export function Verdict({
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

/**
 * Ambient colour off the title's own poster, over a dialog's header and nothing else.
 *
 * The poster, not the backdrop: a backdrop is a still and half of them are a grey wall,
 * while a poster is designed to carry the thing's colour, and blown out of focus it is
 * exactly that — colour, with nothing left to read.
 *
 * Two passes. The first is the field of colour; the second, a tighter blur at low
 * opacity, puts back a suggestion of where the artwork's light and dark actually sat,
 * because one pass alone came out as flat wallpaper. Both are brightness-capped: a
 * poster is artwork and some of them are a sheet of yellow, and left uncapped the
 * artwork decided whether the text under it was readable.
 */
export function PosterWash({
  path,
  className = "h-56",
}: {
  path: string | null;
  className?: string;
}) {
  const src = posterUrl(path, "w342");
  if (!src) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 [mask-image:linear-gradient(to_bottom,black_0%,black_38%,transparent_94%)] ${className}`}
    >
      {/* On paper the cap has to run the other way. Text here is dark, so a wash that
          has been darkened for a dark theme is the worst possible ground for it — the
          poster is lifted and thinned instead, into a pale tint that dark ink sits on. */}
      <img
        src={src}
        alt=""
        className="absolute inset-0 size-full scale-[1.7] object-cover opacity-80 blur-[60px] brightness-[0.42] saturate-[2.4] transform-gpu light:opacity-45 light:brightness-[1.5] light:saturate-[1.5]"
      />
      <img
        src={src}
        alt=""
        className="absolute inset-0 size-full scale-[1.25] object-cover opacity-25 blur-[26px] brightness-[0.5] saturate-[1.6] transform-gpu light:opacity-15 light:brightness-[1.4]"
      />
      {/* A floor under it, weighted to the bottom where the small type sits. */}
      <div className="absolute inset-0 bg-linear-to-b from-surface/10 via-surface/25 to-surface/70 light:from-surface/45 light:via-surface/60 light:to-surface/85" />
    </div>
  );
}

/** The dialog's own close control — a real button, not a floating glyph. */
export const DIALOG_CLOSE_CHIP =
  "grid size-8 cursor-pointer place-items-center rounded-[7px] border border-line-soft/70 bg-canvas/55 text-ink-3 outline-none backdrop-blur-md transition-[color,background-color,border-color,transform] duration-150 ease-out hover:border-line hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] disabled:cursor-default disabled:opacity-50";

/** The same chip, floated over artwork where the dialog has no header rule to sit in. */
export const DIALOG_CLOSE = `absolute top-4 right-4 z-10 max-sm:top-7 ${DIALOG_CLOSE_CHIP}`;
