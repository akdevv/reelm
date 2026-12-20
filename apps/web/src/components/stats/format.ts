import type { ReactNode } from "react";

export const n = (value: number) => value.toLocaleString();

/** Floor, never round: rounding gives "27d 24h". Days only past a certain size. */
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

/** Ranked lists use one unit throughout, so rows compare at a glance. */
export const hrs = (minutes: number) =>
  minutes < 60 ? `${Math.round(minutes)}m` : `${n(Math.round(minutes / 60))}h`;

export type Part = { text: string; unit: boolean };

/** Splits "27d 4h" into numbers and units, so they can be set at different sizes. */
export const parts = (value: string): Part[] =>
  value
    .split(/([a-z]+)/i)
    .filter(Boolean)
    .map((text) => ({ text, unit: /[a-z]/i.test(text) }));

export type Row = {
  key: string;
  label: string;
  value: string;
  /** 0–1 relative to the leader. */
  fraction: number;
};

export type Ranked = {
  id: number;
  title: string;
  year?: number | null;
  value: ReactNode;
};
