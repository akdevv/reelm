import type { ReactNode } from "react";
import { LuCircleAlert, LuCircleCheck } from "react-icons/lu";

const TONES = {
  danger: {
    box: "border-danger/20 bg-danger/[0.07]",
    icon: "text-danger",
    button: "border-danger/25 bg-danger/10 hover:border-danger/40 hover:bg-danger/15",
    glyph: <LuCircleAlert size={16} strokeWidth={2} />,
  },
  success: {
    box: "border-accent/20 bg-accent-wash",
    icon: "text-accent-text",
    button: "border-accent/25 bg-accent/10 hover:border-accent/40 hover:bg-accent/15",
    glyph: <LuCircleCheck size={16} strokeWidth={2} />,
  },
} as const;

/**
 * A boxed message with at most one action. Danger is role=alert, success role=status.
 * `icon`: default per tone, a node to swap it, or false for none.
 */
export function Alert({
  tone = "danger",
  icon = true,
  action,
  className = "",
  children,
}: {
  tone?: keyof typeof TONES;
  icon?: boolean | ReactNode;
  action?: { label: string; onClick: () => void };
  className?: string;
  children: ReactNode;
}) {
  const t = TONES[tone];
  const glyph = icon === true ? t.glyph : icon;

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-md border px-4 py-3 text-[13px] leading-5 text-ink ${t.box} ${className}`}
    >
      {glyph && (
        <span aria-hidden="true" className={`flex h-5 flex-none items-center ${t.icon}`}>
          {glyph}
        </span>
      )}
      <p className="min-w-0 flex-1 text-pretty">{children}</p>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className={`-my-1 flex-none cursor-pointer self-center rounded-sm border px-2.5 py-1 text-[12px] font-medium text-ink outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-accent/50 ${t.button}`}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
