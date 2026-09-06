/** Where the cups sit in the tray, in reading order. */
const CUPS = [
  [52, 70],
  [84, 70],
  [116, 70],
  [52, 98],
  [84, 98],
  [116, 98],
];

/**
 * An open box of chocolates with every cup empty, its lid set down behind it and one
 * wrapper left on the table.
 *
 * A list is a box you fill by hand, and you never know what you're gonna get.
 */
export default function Chocolates({
  className = "w-45 max-w-full",
  compact = false,
}: {
  className?: string;
  /** Cropped to the tray, for the sizes where the lid and the wrapper are just noise. */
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
        {/* Contact pool: tight under the box, gone by the edges */}
        <radialGradient id="box-pool">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.22" />
          <stop offset="60%" stopColor="var(--color-accent)" stopOpacity="0.06" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>

        {/* The table edge fades out instead of stopping */}
        <linearGradient id="box-horizon" x1="0" x2="1">
          <stop offset="0%" stopColor="var(--color-line)" stopOpacity="0" />
          <stop offset="30%" stopColor="var(--color-line)" stopOpacity="1" />
          <stop offset="70%" stopColor="var(--color-line)" stopOpacity="1" />
          <stop offset="100%" stopColor="var(--color-line)" stopOpacity="0" />
        </linearGradient>

        {/* What light there is falls across the near corner of the box */}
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

      {/* The lid, set down behind and slightly askew. No ribbon: at this size it read as
          a bar of chocolate rather than as the lid it is. */}
      <g transform="rotate(-9 150 62)" opacity={compact ? 0 : 1}>
        <rect
          x="120"
          y="34"
          width="62"
          height="60"
          rx="8"
          fill="var(--color-raised)"
          stroke="var(--color-line)"
          strokeWidth="1.5"
        />
        <rect
          x="127"
          y="41"
          width="48"
          height="46"
          rx="5"
          fill="none"
          stroke="var(--color-line)"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
      </g>

      {/* The box itself, from above: rim, recessed tray, and six empty cups */}
      <rect
        x="14"
        y="42"
        width="140"
        height="84"
        rx="11"
        fill="var(--color-raised)"
        stroke="var(--color-line)"
        strokeWidth="1.7"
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

      <g fill="var(--color-canvas)" stroke="var(--color-line)" strokeWidth="1.2">
        {CUPS.map(([cx, cy]) => (
          <ellipse key={`cup-${cx}-${cy}`} cx={cx} cy={cy} rx="14" ry="10.5" />
        ))}
      </g>

      {/* The fluting of the paper cases — all that is left of what was in them */}
      <g stroke="var(--color-ink)" strokeOpacity="0.08" strokeWidth="1.4" fill="none">
        {CUPS.map(([cx, cy]) => (
          <ellipse key={`fold-${cx}-${cy}`} cx={cx} cy={cy} rx="9" ry="6.5" />
        ))}
      </g>

      {/* One wrapper, crumpled, still on the table */}
      <g transform="translate(176 114)" opacity={compact ? 0 : 1}>
        <path
          d="M-12 4c-2-6 3-11 8-10 4 1 4 5 8 5 5 0 8 4 5 7-4 4-18 4-21-2Z"
          fill="var(--color-accent)"
          fillOpacity="0.8"
        />
        <path
          d="M-6 -2c3 2 7 2 10 0"
          stroke="var(--color-canvas)"
          strokeOpacity="0.35"
          strokeWidth="1.4"
          fill="none"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
