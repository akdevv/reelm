import type { ReactNode } from "react";

/**
 * An answer you press. Every one is the same object: an equal tile with a mark and a word.
 *
 * The unselected state is deliberately not faint — these are the things you came here to
 * press, and a row of near-invisible buttons makes the one that is on look like the only
 * one there.
 */
const BASE =
  "group/tile inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[7px] border text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap outline-none transition-[color,background-color,border-color,transform] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none";

const ON = "border-accent/50 bg-accent-wash text-accent-text";
const OFF =
  "border-line bg-raised text-ink-2 hover:border-ink-3/45 hover:bg-line/35 hover:text-ink";

export default function Tile({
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
      className={`${BASE} ${on ? ON : OFF}`}
    >
      {children}
    </button>
  );
}
