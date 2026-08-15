import { posterUrl } from "@/lib/api";

/**
 * Ambient colour off a title's own poster, behind a header and nothing else.
 *
 * The poster, not the backdrop: a backdrop is a still and half of them are a grey wall,
 * while a poster is designed to carry the thing's colour, and blown out of focus it is
 * exactly that — colour, with nothing left to read.
 *
 * Two passes. The first is the field of colour; the second, a tighter blur at low opacity,
 * puts back a suggestion of where the artwork's light and dark actually sat, because one
 * pass alone came out as flat wallpaper. Both are brightness-capped: a poster is artwork
 * and some of them are a sheet of yellow, and left uncapped the artwork decided whether
 * the text under it was readable.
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
      {/* On paper the cap has to run the other way. Text here is dark, so a wash that has
          been darkened for a dark theme is the worst possible ground for it — the poster
          is lifted and thinned instead, into a pale tint that dark ink sits on. */}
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
      {/* A floor under it, weighted to the bottom where the small type sits. */}
      <div className="absolute inset-0 bg-linear-to-b from-surface/10 via-surface/25 to-surface/70 light:from-surface/45 light:via-surface/60 light:to-surface/85" />
    </div>
  );
}
