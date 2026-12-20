/** Titles go in the top; the line underneath is where results would have landed. */
export default function Funnel() {
  return (
    <svg
      viewBox="0 0 200 140"
      className="w-45 max-w-full"
      role="img"
      aria-label="Titles dropping into a filter funnel, with nothing landing below it"
    >
      <defs>
        <clipPath id="funnel-mouth">
          <ellipse cx="100" cy="40" rx="48" ry="11" />
        </clipPath>
        <linearGradient id="funnel-side">
          <stop stopColor="var(--color-raised)" />
          <stop offset="0.32" stopColor="var(--color-line)" />
          <stop offset="0.8" stopColor="var(--color-raised)" />
        </linearGradient>
      </defs>

      <rect
        x="70"
        y="8"
        width="10"
        height="14"
        rx="2"
        transform="rotate(-18 75 15)"
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="1.4"
      />

      <path
        d="M52 40 91 88v23q0 3 3 3h12q3 0 3-3V88l39-48A48 11 0 0 1 52 40Z"
        fill="url(#funnel-side)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      <ellipse
        cx="100"
        cy="40"
        rx="48"
        ry="11"
        fill="var(--color-canvas)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2.4"
      />
      <ellipse
        cx="100"
        cy="40"
        rx="41"
        ry="8.5"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth="1.5"
      />

      <g clipPath="url(#funnel-mouth)">
        <rect
          x="92"
          y="29"
          width="16"
          height="24"
          rx="2"
          transform="rotate(14 100 38.5)"
          fill="var(--color-accent)"
        />
      </g>

      <path
        d="M72 127H128"
        fill="none"
        stroke="var(--color-line)"
        strokeWidth="2"
        strokeDasharray="4.5 4.5"
      />
    </svg>
  );
}
