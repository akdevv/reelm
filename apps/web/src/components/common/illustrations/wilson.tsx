export default function Wilson() {
  return (
    <svg
      viewBox="0 0 200 134"
      className="w-45 max-w-full"
      role="img"
      aria-label="A volleyball with a handprint face, alone on a horizon"
    >
      <defs>
        <radialGradient id="wilson-light" cx="0.32" cy="0.22" r="0.82">
          <stop stopColor="var(--color-ink)" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="var(--color-ink)" stopOpacity="0.04" />
          <stop offset="1" stopColor="var(--color-canvas)" stopOpacity="0.7" />
        </radialGradient>
        <radialGradient id="wilson-shadow">
          <stop stopColor="var(--color-accent)" stopOpacity="0.28" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>
        <clipPath id="wilson-ball">
          <circle cx="100" cy="68" r="51" />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="121" rx="43" ry="6" fill="url(#wilson-shadow)" />
      <g transform="rotate(-9 100 68)">
        <circle cx="100" cy="68" r="51" fill="var(--color-raised)" />
        <circle
          cx="100"
          cy="68"
          r="51"
          fill="url(#wilson-light)"
          stroke="var(--color-ink-3)"
          strokeOpacity="0.55"
          strokeWidth="1.8"
        />

        <g
          clipPath="url(#wilson-ball)"
          fill="none"
          stroke="var(--color-ink-3)"
          strokeOpacity="0.45"
          strokeWidth="1.6"
        >
          <path d="M63 15 Q97 48 151 41 M84 9 Q109 32 144 31" />
          <path d="M79 27 Q55 69 86 129 M65 24 Q40 71 76 126" />
          <path d="M137 41 Q135 102 69 116 M149 40 Q149 102 91 125" />
        </g>

        <path
          fill="var(--color-accent)"
          d="M82 78 73 67Q70 62 74 61C77 60 80 65 84 66L80 48Q79 43 83 43Q86 43 87 47L92 61 91 40Q91 35 95 35Q99 35 99 40L100 59 104 42Q105 38 109 39Q112 40 111 45L108 62 116 50Q119 46 122 49Q124 51 122 55L117 67C115 73 117 82 110 87C100 95 87 90 82 78Z"
        />
        <g fill="var(--color-canvas)">
          <ellipse cx="92" cy="70" rx="2.6" ry="3.3" />
          <ellipse cx="106" cy="69" rx="2.6" ry="3.3" />
        </g>
        <path
          d="M91 79 Q99 86 108 77"
          fill="none"
          stroke="var(--color-canvas)"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
