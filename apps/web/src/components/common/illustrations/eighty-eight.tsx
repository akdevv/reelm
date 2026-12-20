/** 88 MPH needle (Back to the Future). Settles at zero between runs. */
export default function EightyEight() {
  return (
    <svg
      viewBox="0 0 200 140"
      className="w-45 max-w-full"
      role="img"
      aria-label="A speedometer with 88 mph marked in orange"
    >
      <defs>
        <linearGradient id="dial-rim" x2="0" y2="1">
          <stop stopColor="var(--color-line)" />
          <stop offset="1" stopColor="var(--color-raised)" />
        </linearGradient>
      </defs>
      <g transform="translate(100 78)">
        <path
          d="M-55 32A64 64 0 1 1 55 32L43 44H-43Z"
          fill="url(#dial-rim)"
          stroke="var(--color-ink-3)"
          strokeOpacity=".55"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M-49 28A56 56 0 1 1 49 28L39 37H-39Z" fill="var(--color-canvas)" />
        <g stroke="var(--color-ink-2)" strokeLinecap="round">
          {Array.from({ length: 17 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${i * 15 - 120})`}
              d={i % 2 ? "M0-49v4" : "M0-49v9"}
              strokeWidth={i % 2 ? 1.6 : 2.6}
            />
          ))}
        </g>
        <path
          d="M36-36A51 51 0 0 1 44 25"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M36-36A51 51 0 0 1 44 25"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0"
          className="blur-[3px] motion-safe:animate-[dial-glow_5s_linear_infinite]"
        />
        <g textAnchor="middle" className="font-mono">
          <text x="26" y="3" fontSize="15" fontWeight="600" fill="var(--color-accent-text)">
            88
          </text>
          <text y="27" fontSize="10" letterSpacing="2" fill="var(--color-ink-3)">
            MPH
          </text>
        </g>
        <path
          d="M-39 22L5-7 9 1Z"
          fill="var(--color-accent)"
          className="origin-top-left motion-safe:animate-[needle-sweep_5s_ease-in-out_infinite]"
        />
        <circle r="7" fill="var(--color-raised)" stroke="var(--color-ink-3)" strokeWidth="1.5" />
        <circle r="3" fill="var(--color-accent)" />
      </g>
    </svg>
  );
}
