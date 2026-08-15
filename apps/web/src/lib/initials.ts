/**
 * Two letters to stand in for artwork that does not exist — a poster TMDB has not got, a
 * headshot it has never had. A leading article is dropped, so "The Godfather" is GO rather
 * than TG; on a person's name there is nothing to drop.
 */
export const initials = (name: string) =>
  name
    .replace(/^(the|a|an)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();
