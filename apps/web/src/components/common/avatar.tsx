import { initials } from "@/lib/initials";

/**
 * A person, at whatever size the page needs one. GitHub gives us an avatar for almost
 * everybody; the two letters are for the almost.
 */
export default function Avatar({
  name,
  handle,
  src,
  size = 40,
  className = "",
}: {
  name: string | null;
  handle: string;
  src: string | null;
  size?: number;
  className?: string;
}) {
  const shared = `flex-none rounded-full shadow-card ring-1 ring-ink/10 ${className}`;

  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`${shared} object-cover`}
      />
    );
  }

  return (
    <span
      style={{ width: size, height: size, fontSize: Math.round(size / 3) }}
      className={`${shared} grid place-items-center bg-raised font-display text-ink-2`}
    >
      {initials(name ?? handle)}
    </span>
  );
}
