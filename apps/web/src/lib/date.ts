/** Largest first: the first unit the gap clears is used. */
const STEPS = [
  ["y", 31_536_000],
  ["mo", 2_592_000],
  ["w", 604_800],
  ["d", 86_400],
  ["h", 3_600],
  ["m", 60],
] as const;

/**
 * "2d ago", "3w ago", "just now". One unit only. Hand-written because Intl gives "last
 * wk.".
 */
export function since(iso: string | null | undefined) {
  const at = iso ? Date.parse(iso) : NaN;
  if (Number.isNaN(at)) return null;

  const gap = Math.floor(Math.abs(Date.now() - at) / 1000);
  if (gap < 60) return "just now";

  for (const [unit, size] of STEPS) {
    if (gap >= size) return `${Math.floor(gap / size)}${unit} ago`;
  }
  return "just now";
}
