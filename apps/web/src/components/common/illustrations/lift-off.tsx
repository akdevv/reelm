/** Lift Off: a little house taking its first trip, from Up. */
export default function LiftOff() {
  return (
    <svg
      viewBox="0 0 200 150"
      className="w-45 max-w-full"
      role="img"
      aria-label="A little house lifted by a bunch of balloons"
    >
      <defs>
        <linearGradient id="balloon" x2=".8" y2="1">
          <stop stopColor="var(--color-accent-text)" />
          <stop offset="1" stopColor="var(--color-accent)" />
        </linearGradient>
      </defs>
      <g stroke="var(--color-ink-3)" strokeOpacity=".65" strokeWidth="1.5" fill="none">
        <path d="M81 44 99 85 132 42M99 85 109 39" />
      </g>
      {[
        [105, 23],
        [85, 33],
        [126, 34],
        [95, 48],
        [118, 50],
      ].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y}) rotate(${x - 105})`}>
          <path
            d="M0 19C-7 19-16 7-16-2a16 16 0 0 1 32 0C16 7 7 19 0 19Z"
            fill={i === 1 || i === 4 ? "var(--color-raised)" : "url(#balloon)"}
            stroke={i === 1 || i === 4 ? "var(--color-ink-3)" : "var(--color-accent)"}
            strokeWidth="1.4"
          />
          <path
            d="M-10-4q1-6 7-8"
            stroke="white"
            strokeOpacity=".25"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ))}
      <g
        fill="var(--color-raised)"
        stroke="var(--color-ink-3)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      >
        <path d="M94 102V85H104V102M72 107H125V135H72Z" />
        <path d="M64 110 79 96H116L132 110Z" fill="var(--color-surface)" />
        <path d="M78 135V109L92 94 106 109V135Z" />
        <path d="M74 112 92 92 110 112" fill="none" />
        <path d="M87 135V118H97V135" fill="var(--color-canvas)" />
        <path d="M113 117h7v9h-7zM89 105h6v6h-6z" stroke="none" fill="var(--color-accent-text)" />
      </g>
    </svg>
  );
}
