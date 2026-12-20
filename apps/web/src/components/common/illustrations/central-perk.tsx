/** Central Perk: the orange couch from Friends, every seat free. */
export default function CentralPerk() {
  return (
    <svg
      viewBox="0 0 200 134"
      className="w-45 max-w-full"
      role="img"
      aria-label="An empty orange coffeehouse couch"
    >
      <defs>
        <linearGradient id="couch-velvet" x2="0" y2="1">
          <stop stopColor="var(--color-accent-text)" />
          <stop offset="1" stopColor="var(--color-accent)" />
        </linearGradient>
        <radialGradient id="couch-shadow">
          <stop stopColor="var(--color-accent)" stopOpacity=".24" />
          <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="114" rx="88" ry="7" fill="url(#couch-shadow)" />
      <path
        d="M43 98v13m114-13v13"
        stroke="var(--color-ink-3)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <g fill="url(#couch-velvet)">
        <path d="M36 86V56Q36 39 54 39C76 39 72 26 100 26S124 39 146 39Q164 39 164 56V86Z" />
        <rect x="32" y="79" width="136" height="23" rx="8" />
      </g>
      <rect x="32" y="79" width="136" height="23" rx="8" opacity=".23" />
      <g opacity=".28">
        {[64, 88, 112, 136].map((x) => (
          <circle key={x} cx={x} cy="55" r="2.6" />
        ))}
      </g>
      <g fill="url(#couch-velvet)" stroke="black" strokeOpacity=".19" strokeWidth="1.5">
        <rect x="43" y="73" width="114" height="16" rx="7" />
        <path d="M81 73V89M119 73V89" />
        {[0, 1].map((side) => (
          <g key={side} transform={side ? "translate(200 0) scale(-1 1)" : undefined}>
            <path d="M26 75H49V96Q49 103 41 103H34Q26 103 26 96Z" />
            <circle cx="37.5" cy="73" r="15" />
            <circle cx="37.5" cy="73" r="8" fill="none" />
          </g>
        ))}
      </g>
    </svg>
  );
}
