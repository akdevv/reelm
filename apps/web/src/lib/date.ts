/** Largest first: the first unit the gap clears is the one worth saying. */
const STEPS = [
  ["y", 31_536_000],
  ["mo", 2_592_000],
  ["w", 604_800],
  ["d", 86_400],
  ["h", 3_600],
  ["m", 60],
] as const;

/**
 * "2d ago", "3w ago", "just now". One unit, never two — a shelf wants to know which list
 * is alive, not the exact hour it last moved.
 *
 * Written out rather than handed to `Intl.RelativeTimeFormat`, which renders a week as
 * "last wk." and a month as "last mo." — an abbreviation and a special case in the same
 * breath, in a row of numbers that otherwise all read the same way.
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
