import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export type Tab<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Accessible name for icon-only tabs. */
  title?: string;
};

type TabsProps<T extends string> = {
  /** Names the group for screen readers. */
  label: string;
  value: T;
  options: Tab<T>[];
  onChange: (value: T) => void;
  /** Colour the chosen tab's text with the accent. */
  accent?: boolean;
  /** Stretch to the container: always, or only on small screens. */
  fill?: boolean | "mobile";
  /** Keep the phone height on wide screens too, for strips that lead a page. */
  tall?: boolean;
};

type Pill = { left: number; width: number };

/** A segmented control. One pill measures the chosen tab and slides to it. */
export default function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
  accent,
  fill,
  tall,
}: TabsProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<Pill | null>(null);

  const groupSize =
    fill === "mobile"
      ? "h-10 w-full lg:h-8 lg:w-auto lg:flex-none"
      : fill
        ? "h-10 w-full"
        : "h-9 flex-none";
  const optionSize = fill === "mobile" ? "flex-1 lg:flex-none" : fill ? "flex-1" : "";

  useLayoutEffect(() => {
    const activeButton = groupRef.current?.querySelector<HTMLElement>(
      'button[aria-pressed="true"]',
    );
    if (!activeButton) {
      setPill(null);
      return;
    }

    const updatePill = () =>
      setPill({ left: activeButton.offsetLeft, width: activeButton.offsetWidth });
    updatePill();

    // Tab widths change with the container; the pill follows.
    const resizeObserver = new ResizeObserver(updatePill);
    resizeObserver.observe(activeButton);
    return () => resizeObserver.disconnect();
  }, [value, options.length]);

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={label}
      className={`relative flex items-stretch rounded-sm border border-line-soft bg-surface p-0.5 ${tall ? "" : "lg:h-8"} ${groupSize}`}
    >
      <span
        aria-hidden="true"
        style={pill ? { transform: `translateX(${pill.left}px)`, width: pill.width } : undefined}
        className={`pointer-events-none absolute inset-y-0.5 left-0 rounded-[6px] bg-raised shadow-[0_1px_2px_rgba(0,0,0,0.22)] inset-ring-1 inset-ring-ink/6 transition-[transform,width] duration-200 ease-out motion-reduce:transition-none ${
          pill ? "" : "opacity-0"
        }`}
      />

      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            title={option.title}
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
            className={[
              optionSize,
              // Tighter padding so four icon+word tabs fit a 360px phone. ponytail: fits
              // from 340px; go icon-only below that if needed.
              "relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] px-2.5 max-sm:gap-1 max-sm:px-1.5 text-[13px] max-sm:text-[12.5px] font-medium tracking-[-0.01em] whitespace-nowrap outline-none transition-[color,transform] duration-150 ease-out focus-visible:inset-ring-2 focus-visible:inset-ring-line active:scale-[0.97] motion-reduce:transition-none",
              isActive ? (accent ? "text-accent-text" : "text-ink") : "text-ink-3 hover:text-ink-2",
            ].join(" ")}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
