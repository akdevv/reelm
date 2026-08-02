import { Link } from "react-router";
import { LuArrowLeft } from "react-icons/lu";
import { Button } from "@/components/ui/button";

// Shared by the fills and the clip paths that trim their shading.
const SPIRE = "M100 14C98 44 96 68 30 92A70 7 0 0 1 170 92C104 68 102 44 100 14Z";
const UNDER =
  "M30 93A70 7 0 0 0 170 93C126 101 110 120 102.4 147a2.4 2.4 0 0 1-4.8 0C90 120 74 101 30 93Z";
const NEAR_RIM = "M30 93A70 7 0 0 0 170 93";
const FAR_RIM = "M30 92A70 7 0 0 1 170 92";

function Totem() {
  return (
    <svg
      viewBox="0 0 200 168"
      className="w-47.5 max-w-full"
      role="img"
      aria-label="A spinning top, still wobbling"
    >
      <defs>
        <linearGradient id="spire" x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="var(--color-accent-text)" />
          <stop offset="100%" stopColor="var(--color-accent)" />
        </linearGradient>
        {/* Contact pool — soft edged, a hard ellipse reads as unfinished */}
        <radialGradient id="pool">
          <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.3" />
          <stop offset="55%" stopColor="var(--color-accent)" stopOpacity="0.1" />
          <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
        </radialGradient>

        {/* Rim strokes fade out before the brim tapers to its points */}
        <linearGradient id="rimDark" x1="0" x2="1">
          <stop offset="0%" stopColor="#000" stopOpacity="0" />
          <stop offset="26%" stopColor="#000" stopOpacity="0.16" />
          <stop offset="74%" stopColor="#000" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rimLight" x1="0" x2="1">
          <stop offset="0%" stopColor="#fff" stopOpacity="0" />
          <stop offset="30%" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="70%" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </linearGradient>

        {/* Clipping tapers the shading: a wide stroke trimmed to the body */}
        <clipPath id="spireClip">
          <path d={SPIRE} />
        </clipPath>
        <clipPath id="underClip">
          <path d={UNDER} />
        </clipPath>
      </defs>

      <ellipse cx="100" cy="153" rx="30" ry="7" fill="url(#pool)" />

      <g className="origin-[100px_148px] animate-[totem-wobble_2.8s_ease-in-out_infinite] motion-reduce:animate-none">
        {/* Saucer, then the spire above it and the underside below */}
        <ellipse cx="100" cy="92" rx="70" ry="7" fill="var(--color-accent-text)" />
        <path d={SPIRE} fill="url(#spire)" />
        <path d={UNDER} fill="var(--color-accent)" />

        <g clipPath="url(#spireClip)">
          <path
            d="M95 18C93 48 91 72 44 91"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.2"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M107 30C107 56 112 76 150 91"
            fill="none"
            stroke="#000"
            strokeOpacity="0.1"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>

        <g clipPath="url(#underClip)">
          <path
            d="M60 99C76 114 90 131 98 147"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.11"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M138 99C122 116 108 132 102 147"
            fill="none"
            stroke="#000"
            strokeOpacity="0.13"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>

        {/* Back edge catches light, near edge turns under into shadow */}
        <path d={FAR_RIM} fill="none" stroke="url(#rimLight)" strokeWidth="1.25" />
        <path d={NEAR_RIM} fill="none" stroke="url(#rimDark)" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export default function NotFound() {
  return (
    // 13rem = page pt-6 + navbar h-14 + its mb-12 + page pb-20, so this fills
    // whatever height is left and centres in it.
    <section className="flex min-h-[calc(100dvh-13rem)] flex-col items-center justify-center py-8 text-center">
      <Totem />

      <h1 className="mt-6 max-w-[14ch] font-display text-5xl leading-[0.98] font-normal text-ink sm:text-6xl">
        Still spinning<span className="text-accent-text">.</span>
      </h1>

      <p className="mt-4 max-w-[32ch] text-[15px] leading-relaxed text-balance text-ink-2">
        Somewhere between a dream and a typo. Probably the typo.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <Button asChild>
          <Link to="/archive">
            <LuArrowLeft size={14} />
            Go to archive
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/">Go home</Link>
        </Button>
      </div>
    </section>
  );
}
