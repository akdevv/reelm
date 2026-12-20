/** The film has run off the reel. The two torn ends share the same zigzag. */
export default function BrokenReel() {
  return (
    <svg
      viewBox="0 0 200 134"
      className="w-45 max-w-full"
      role="img"
      aria-label="A film reel with a broken strip of film"
    >
      <defs>
        <radialGradient id="reel-pool">
          <stop stopColor="var(--color-accent)" stopOpacity="0.24" />
          <stop offset="60%" stopColor="var(--color-accent)" stopOpacity="0.07" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="reel-horizon">
          <stop stopColor="var(--color-line)" stopOpacity="0" />
          <stop offset="30%" stopColor="var(--color-line)" />
          <stop offset="70%" stopColor="var(--color-line)" />
          <stop offset="100%" stopColor="var(--color-line)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="reel-warm" cx="0.3" cy="0.2" r="0.8">
          <stop stopColor="var(--color-accent)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="81" cy="125" rx="43" ry="5.5" fill="url(#reel-pool)" />
      <path d="M12 125h178" stroke="url(#reel-horizon)" strokeWidth="1.25" />

      <g
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeOpacity="0.6"
        strokeLinejoin="round"
      >
        <path
          d="M78 102Q110 105 132 86l-2 8 6 4-3 7Q110 124 78 119Z
             M149 81l-2 8 6 4-3 7Q170 97 182 116l3-18Q171 78 149 81Z"
          strokeWidth="1.8"
        />
        <path
          d="M96 105Q115 103 127 93M96 116Q115 114 129 104
             M154 84Q170 83 182 99M156 96Q169 95 180 108"
          fill="none"
          strokeWidth="2.5"
          strokeDasharray="3 4"
        />

        <g transform="translate(76 72)">
          <circle cx="6" r="45" fill="var(--color-surface)" strokeWidth="1.8" />
          <circle r="45" strokeWidth="2" />
          <circle r="44" fill="url(#reel-warm)" stroke="none" />
          <circle
            r="39.5"
            fill="none"
            stroke="var(--color-line)"
            strokeOpacity="1"
            strokeWidth="1.5"
          />
          <g fill="var(--color-canvas)" strokeWidth="1.5">
            {[0, 72, 144, 216, 288].map((angle) => (
              <circle key={angle} cy="-25" r="11.5" transform={`rotate(${angle})`} />
            ))}
          </g>
          <circle r="9" fill="var(--color-surface)" strokeWidth="1.6" />
          <circle r="5.5" fill="var(--color-accent)" stroke="none" />
        </g>
      </g>

      <path
        d="M129 72l-6-9m15 6 1-14m8 16 8-9"
        stroke="var(--color-accent)"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
