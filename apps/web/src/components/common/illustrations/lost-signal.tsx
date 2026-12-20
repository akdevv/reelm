/** The dish still transmits; the signal is what gave out. */
export default function LostSignal() {
  return (
    <svg
      viewBox="0 0 200 140"
      className="w-45 max-w-full"
      role="img"
      aria-label="A dish antenna transmitting, its outermost wave broken into three pieces"
    >
      <defs>
        <linearGradient id="dish-shade" x2="0" y2="1">
          <stop stopColor="var(--color-line)" />
          <stop offset="1" stopColor="var(--color-raised)" />
        </linearGradient>
      </defs>
      <g
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2"
        strokeLinejoin="round"
      >
        <rect x="65.1" y="77" width="5" height="39" rx="2.5" />
        <rect x="51.9" y="113" width="31.5" height="7" rx="3.5" />
      </g>

      <g transform="translate(69 78) rotate(49)">
        <path
          d="M-40-23Q0 27 40-23Z"
          fill="url(#dish-shade)"
          stroke="var(--color-ink-3)"
          strokeOpacity="0.6"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        <path
          d="M0-2 0-40"
          fill="none"
          stroke="var(--color-ink-3)"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cy="-42" r="4.5" fill="var(--color-accent)" />

        <g fill="none" strokeWidth="2.4" strokeLinecap="round">
          <path d="M-8-52.2A13 13 0 0 1 8-52.2" stroke="var(--color-ink-2)" />
          <path
            d="M-14.8-60.9A24 24 0 0 1 14.8-60.9"
            stroke="var(--color-ink-2)"
            strokeOpacity="0.5"
          />
          <g
            stroke="var(--color-accent)"
            className="animate-[signal-drop_3s_var(--ease-soft)_infinite] motion-reduce:animate-none"
          >
            <path d="M-21.5-69.6A35 35 0 0 1-12-74.9" />
            <path d="M-5.5-76.6A35 35 0 0 1 5.5-76.6" />
            <path d="M12-74.9A35 35 0 0 1 21.5-69.6" />
          </g>
        </g>
      </g>

      <circle
        cx="67.6"
        cy="76.9"
        r="5"
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeWidth="2"
      />
    </svg>
  );
}
