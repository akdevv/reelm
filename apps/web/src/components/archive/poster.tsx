import { useState, type ReactNode } from "react";
import { posterUrl } from "@/lib/api";

const initials = (title: string) =>
  title
    .replace(/^(the|a|an)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();

type PosterProps = {
  path: string | null;
  title: string;
  size?: "w185" | "w342" | "w500";
  className?: string;
  monogram?: string;
  label?: boolean;
  children?: ReactNode;
};

export default function Poster({
  path,
  title,
  size,
  className = "",
  monogram = "text-[34px]",
  label = false,
  children,
}: PosterProps) {
  const src = posterUrl(path, size);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);

  return (
    <div className={`relative aspect-2/3 overflow-hidden bg-surface ${className}`}>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-linear-to-b from-raised to-surface px-[12%] text-center">
        <span className={`font-display leading-none tracking-[0.03em] text-ink/22 ${monogram}`}>
          {initials(title)}
        </span>

        {label && (
          <span className="line-clamp-2 font-mono text-[9.5px] leading-[1.6] tracking-widest text-ink-3/85 uppercase">
            {title}
          </span>
        )}
      </div>

      {src && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 size-full object-cover transition-[opacity,scale] duration-300 ease-soft transform-gpu ${
            loadedSrc === src ? "opacity-100" : "opacity-0"
          }`}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setLoadedSrc(null)}
        />
      )}

      {children}
    </div>
  );
}
