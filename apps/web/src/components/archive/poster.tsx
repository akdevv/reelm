import type { ReactNode } from "react";

import { posterUrl } from "@/lib/api";

const initials = (title: string) =>
  title
    .replace(/^(the|a|an)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();

/**
 * Artwork, or a monogram standing in for it — never a broken image. The fallback
 * sits underneath and the poster resolves over it, so nothing flashes empty.
 */
export default function Poster({
  path,
  title,
  size,
  className = "",
  monogram = "text-[30px]",
  label = false,
  children,
}: {
  path: string | null;
  title: string;
  size?: "w185" | "w342" | "w500";
  className?: string;
  /** The monogram scales with the frame, and the frame varies a lot. */
  monogram?: string;
  /** Only roomy frames can carry the title as well as the monogram. */
  label?: boolean;
  children?: ReactNode;
}) {
  const src = posterUrl(path, size);

  return (
    <div className={`relative aspect-2/3 overflow-hidden bg-surface ${className}`}>
      <div
        className={`absolute inset-0 flex flex-col bg-linear-160 from-raised to-surface p-3 ${
          label ? "justify-between" : "justify-center"
        }`}
      >
        <span className={`font-mono leading-none tracking-tight text-ink/20 ${monogram}`}>
          {initials(title)}
        </span>
        {label && <span className="text-[11px] leading-snug text-ink-3">{title}</span>}
      </div>

      {src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 ease-out"
          onLoad={(event) => event.currentTarget.classList.replace("opacity-0", "opacity-100")}
          /* Hidden, not removed: React still owns this node and will remove it itself. */
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
        />
      )}

      {children}
    </div>
  );
}
