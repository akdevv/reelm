import { useEffect, useState } from "react";

/** The portrait code is heavy, so it loads only when needed. */
const drawer = () => import("@/lib/portrait");

/**
 * Their photo, or a drawn portrait seeded on the handle when there's none or it fails.
 */
export default function Avatar({
  handle,
  src,
  size = 40,
  className = "",
}: {
  /** Unused: the portrait is seeded on the handle. */
  name?: string | null;
  handle: string;
  src: string | null;
  size?: number;
  className?: string;
}) {
  // The photo that failed, so a new one gets its own try.
  const [failed, setFailed] = useState<string | null>(null);
  const photo = src && src !== failed ? src : null;

  // Keyed on the handle, so a reused component never shows the last person's face.
  const [drawn, setDrawn] = useState<{ handle: string; uri: string } | null>(null);
  useEffect(() => {
    if (photo) return;
    let live = true;
    void drawer().then(({ portrait }) => live && setDrawn({ handle, uri: portrait(handle) }));
    return () => {
      live = false;
    };
  }, [photo, handle]);

  const uri = photo ?? (drawn?.handle === handle ? drawn.uri : null);
  const shared = `flex-none rounded-full shadow-card ring-1 ring-ink/10 ${className}`;

  if (!uri) {
    return <span style={{ width: size, height: size }} className={`${shared} block bg-raised`} />;
  }

  return (
    <img
      src={uri}
      onError={() => photo && setFailed(photo)}
      alt=""
      width={size}
      height={size}
      // Don't send our page URL to Google as the referrer.
      referrerPolicy="no-referrer"
      style={{ width: size, height: size }}
      className={`${shared} object-cover`}
    />
  );
}
