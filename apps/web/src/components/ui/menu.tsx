import type { ReactNode } from "react";
import { LuEllipsisVertical } from "react-icons/lu";

import Popover from "@/components/ui/popover";

const TRIGGER =
  "grid size-8 place-items-center rounded-[7px] border border-line-soft bg-surface text-ink-2 outline-none transition-[color,border-color,background-color,transform] duration-150 ease-out group-open:border-line group-open:bg-raised group-open:text-ink hover:border-line hover:bg-raised/50 hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96]";

const ITEM =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-[6px] px-2 py-2 text-[13px] outline-none transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-50";

const PLAIN = "text-ink-2 hover:bg-raised hover:text-ink focus-visible:bg-raised";
/** Only danger items are coloured. */
const DANGER = "text-ink-2 hover:bg-danger/10 hover:text-danger focus-visible:bg-danger/10";

/** The overflow menu, for page actions that don't need their own button. */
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
  /** Trigger sizing, to match neighbouring controls. */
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

/** One row. `href` makes it a link or a download. */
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
  /** A mono note on the right: "lossless", "json · csv". */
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

/** A rule between groups, so a destructive item never sits flush. */
export function MenuRule() {
  return <hr className="mx-1 my-1.5 border-line-soft" />;
}
