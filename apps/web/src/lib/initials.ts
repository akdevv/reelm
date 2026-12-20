/** Two letters for missing artwork. Drops a leading article: "The Godfather" is GO. */
export const initials = (name: string) =>
  name
    .replace(/^(the|a|an)\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0] ?? "")
    .join("")
    .toUpperCase();
