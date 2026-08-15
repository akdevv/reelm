import Logo from "@/components/layout/logo";

type LoaderProps = {
  size?: number;
  fill?: string;
  secondary?: string;
  className?: string;
  text?: string;
};

const FILL = "var(--color-accent)";
const SECONDARY = "color-mix(in oklab, var(--color-ink-3) 45%, transparent)";

const DURATION = "1.7s";
const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";
const KEYFRAMES = `
@keyframes reelm-fill {
  0%   { clip-path: inset(0 100% 0 0); animation-timing-function: ${EASING} }
  42%  { clip-path: inset(0 0 0 0) }
  54%  { clip-path: inset(0 0 0 0); animation-timing-function: ${EASING} }
  96%  { clip-path: inset(0 0 0 100%) }
  100% { clip-path: inset(0 0 0 100%) }
}
@keyframes reelm-pulse {
  50% { opacity: 0.55 }
}
@media (prefers-reduced-motion: reduce) {
  [data-reelm-loader-sweep] {
    animation: none !important;
    clip-path: none !important;
  }
  [data-reelm-loader-text] { animation: none !important; }
}`;

export default function Loader({ size = 22, fill, secondary, className = "", text }: LoaderProps) {
  return (
    <span
      role={text ? "status" : undefined}
      aria-hidden={text ? undefined : true}
      className={`inline-flex items-center gap-2.5 ${className}`}
    >
      <style>{KEYFRAMES}</style>

      <span
        className="relative block flex-none"
        style={{
          width: size,
          aspectRatio: "89 / 55",
          color: secondary ?? SECONDARY,
        }}
      >
        <Logo className="absolute inset-0 size-full" />
        <span
          data-reelm-loader-sweep
          className="absolute inset-0 block"
          style={{
            color: fill ?? FILL,
            animation: `reelm-fill ${DURATION} linear infinite`,
          }}
        >
          <Logo className="absolute inset-0 size-full" />
        </span>
      </span>

      {text && (
        <span
          data-reelm-loader-text
          className="text-[12.5px] leading-none font-medium tracking-[-0.01em] text-ink-3"
          style={{ animation: `reelm-pulse ${DURATION} ease-in-out infinite` }}
        >
          {text}
        </span>
      )}
    </span>
  );
}
