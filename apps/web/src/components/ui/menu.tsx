import type { ReactNode } from "react";
import { LuEllipsisVertical } from "react-icons/lu";

import Popover from "@/components/ui/popover";

const TRIGGER =
  "grid size-8 place-items-center rounded-[7px] border border-line-soft bg-surface text-ink-2 outline-none transition-[color,border-color,background-color,transform] duration-150 ease-out group-open:border-line group-open:bg-raised group-open:text-ink hover:border-line hover:bg-raised/50 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96]";

const ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-2 text-[13px] outline-none transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-50";

const PLAIN = "text-ink-2 hover:bg-raised hover:text-ink focus-visible:bg-raised";
/** Danger items are the only ones that carry colour. */
const DANGER = "text-ink-2 hover:bg-danger/10 hover:text-danger focus-visible:bg-danger/10";

/**
 * The overflow menu.
 *
 * What goes in one: the things you do to the page you are on, but rarely. A button that
 * earns its own place on screen should have one; everything else belongs here.
 */
export default function Menu({
  label,
  children,
  align = "right",
  className = "w-52",
  triggerClassName = "",
}: {
  label: string;
  children: ReactNode;
  align?: "left" | "right";
  className?: string;
  /** Sizing, where a bar wants the trigger to match the controls beside it. */
  triggerClassName?: string;
}) {
  return (
    <Popover
      label={label}
      align={align}
      trigger={<LuEllipsisVertical size={15} strokeWidth={2.2} aria-hidden="true" />}
      triggerClassName={`${TRIGGER} ${triggerClassName}`}
      className={`p-1.5 ${className}`}
    >
      {children}
    </Popover>
  );
}

/** One row. `href` makes it a link — somewhere to go, or a download. */
export function MenuItem({
  icon,
  hint,
  danger,
  href,
  download,
  disabled,
  onClick,
  children,
}: {
  icon?: ReactNode;
  /** The mono aside on the right end: "lossless", "json · csv". */
  hint?: string;
  danger?: boolean;
  href?: string;
  download?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}) {
  const className = `${ITEM} ${danger ? DANGER : PLAIN}`;
  const body = (
    <>
      {icon && (
        <span aria-hidden="true" className={`flex-none ${danger ? "" : "text-ink-3"}`}>
          {icon}
        </span>
      )}
      {children}
      {hint && <span className="ml-auto font-mono text-[10.5px] text-ink-3">{hint}</span>}
    </>
  );

  return href ? (
    <a href={href} download={download} className={className}>
      {body}
    </a>
  ) : (
    <button type="button" disabled={disabled} onClick={onClick} className={className}>
      {body}
    </button>
  );
}

/** Names a group of items — "Export", "Import". */
export function MenuLabel({ children }: { children: ReactNode }) {
  return (
    <p className="px-2 pt-1 pb-1 text-[10px] tracking-[0.09em] text-ink-3 uppercase">{children}</p>
  );
}

/** A rule between groups — a destructive item should never sit flush. */
export function MenuRule() {
  return <hr className="mx-1 my-1.5 border-line-soft" />;
}
