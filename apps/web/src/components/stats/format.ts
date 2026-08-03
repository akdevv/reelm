import type { ReactNode } from "react";

export const n = (value: number) => value.toLocaleString();

/**
 * Floor, never round: rounding the remainder up produces "27d 24h", which is a day
 * nobody has. Days only once the hours have stopped being imaginable.
 */
export const fmt = (minutes: number): string => {
  if (!minutes) return "0m";
  if (minutes >= 6000) {
    return `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`;
  }
  if (minutes >= 60) {
    const rest = Math.round(minutes % 60);
    return `${Math.floor(minutes / 60)}h ${rest ? `${rest}m` : ""}`.trim();
  }
  return `${Math.round(minutes)}m`;
};

/**
 * Ranked lists compare rows against each other, so they hold one unit: 128h beside 71h,
 * never "5d 8h" beside "71h 55m", which the eye cannot rank without doing arithmetic.
 */
export const hrs = (minutes: number) =>
  minutes < 60 ? `${Math.round(minutes)}m` : `${n(Math.round(minutes / 60))}h`;

export type Part = { text: string; unit: boolean };

/** Splits "27d 4h" into numerals and units, so the hero can set them at different sizes. */
export const parts = (value: string): Part[] =>
  value
    .split(/([a-z]+)/i)
    .filter(Boolean)
    .map((text) => ({ text, unit: /[a-z]/i.test(text) }));

export type Row = {
  key: string;
  label: string;
  value: string;
  /** 0–1 of the leader. The bar is relative because an absolute scale leaves every row stubby. */
  fraction: number;
};

export type Ranked = {
  id: number;
  title: string;
  year?: number | null;
  value: ReactNode;
};
