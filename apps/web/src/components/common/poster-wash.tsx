import { posterUrl } from "@/lib/api";

/**
 * Blurred colour from the title's poster behind a header. Two passes, brightness-capped
 * so text stays readable.
 */
export default function PosterWash({
  path,
  className = "h-56",
}: {
  path: string | null;
  className?: string;
}) {
  const src = posterUrl(path, "w342");
  if (!src) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 [mask-image:linear-gradient(to_bottom,black_0%,black_38%,transparent_94%)] ${className}`}
    >
      {/* Light theme: lift and thin the wash so dark text sits on it. */}
      <img
        src={src}
        alt=""
        className="absolute inset-0 size-full scale-[1.7] object-cover opacity-80 blur-[60px] brightness-[0.42] saturate-[2.4] transform-gpu light:opacity-45 light:brightness-[1.5] light:saturate-[1.5]"
      />
      <img
        src={src}
        alt=""
        className="absolute inset-0 size-full scale-[1.25] object-cover opacity-25 blur-[26px] brightness-[0.5] saturate-[1.6] transform-gpu light:opacity-15 light:brightness-[1.4]"
      />
      <div className="absolute inset-0 bg-linear-to-b from-surface/10 via-surface/25 to-surface/70 light:from-surface/45 light:via-surface/60 light:to-surface/85" />
    </div>
  );
}
