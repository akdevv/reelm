const CUPS = [
  [52, 70],
  [84, 70],
  [116, 70],
  [52, 98],
  [84, 98],
  [116, 98],
];

/** An open, empty box of chocolates, for empty lists. */
export default function Chocolates({
  className = "w-45 max-w-full",
  compact = false,
}: {
  className?: string;
  /** Cropped to the tray for small sizes. */
  compact?: boolean;
}) {
  return (
    <svg
      viewBox={compact ? "8 36 152 96" : "0 0 200 134"}
      className={className}
      role="img"
      aria-label="An open box of chocolates with every cup empty"
    >
      <defs>
        <radialGradient id="box-pool">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.22" />
          <stop offset="60%" stopColor="var(--color-accent)" stopOpacity="0.06" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="box-horizon" x1="0" x2="1">
          <stop offset="0%" stopColor="var(--color-line)" stopOpacity="0" />
          <stop offset="30%" stopColor="var(--color-line)" stopOpacity="1" />
          <stop offset="70%" stopColor="var(--color-line)" stopOpacity="1" />
          <stop offset="100%" stopColor="var(--color-line)" stopOpacity="0" />
        </linearGradient>

        <linearGradient id="box-lit" x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {!compact && (
        <>
          <ellipse cx="92" cy="126" rx="66" ry="6" fill="url(#box-pool)" />
          <path d="M14 126h172" stroke="url(#box-horizon)" strokeWidth="1.25" />
        </>
      )}

      {!compact && (
        <g transform="rotate(-8 111 63)" stroke="var(--color-ink-3)" strokeOpacity="0.45">
          <rect
            x="41"
            y="21"
            width="140"
            height="84"
            rx="11"
            fill="var(--color-raised)"
            strokeWidth="1.8"
          />
          <rect x="48" y="28" width="126" height="70" rx="6" fill="none" />
        </g>
      )}

      <rect
        x="14"
        y="42"
        width="140"
        height="84"
        rx="11"
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.55"
        strokeWidth="1.8"
      />
      <rect x="14" y="42" width="140" height="84" rx="11" fill="url(#box-lit)" />
      <rect
        x="24"
        y="52"
        width="120"
        height="64"
        rx="7"
        fill="var(--color-canvas)"
        stroke="var(--color-line)"
        strokeWidth="1.1"
      />

      <g
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.4"
        strokeWidth="1.4"
      >
        {CUPS.map(([cx, cy]) => (
          <ellipse key={`cup-${cx}-${cy}`} cx={cx} cy={cy} rx="14" ry="10.5" />
        ))}
      </g>

      <g fill="var(--color-canvas)">
        {CUPS.map(([cx, cy]) => (
          <ellipse key={`fold-${cx}-${cy}`} cx={cx} cy={cy} rx="9" ry="6.5" />
        ))}
      </g>

      {!compact && (
        <g transform="translate(176 115) rotate(-18)" fill="var(--color-accent)">
          <path d="M-6 0-15-5-14 0-15 5ZM6 0 15-5 14 0 15 5Z" />
          <rect x="-7" y="-6" width="14" height="12" rx="5" />
          <path
            d="M-3-3h5"
            stroke="white"
            strokeOpacity="0.4"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
