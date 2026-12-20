import { twMerge } from "tailwind-merge";

/** Joins class names; a later Tailwind class overrides a conflicting earlier one. */
export const cn = (...parts: (string | false | null | undefined)[]) =>
  twMerge(parts.filter(Boolean).join(" "));
