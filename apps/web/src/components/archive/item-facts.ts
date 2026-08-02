import type { ItemDetail } from "@reelm/shared";

export const runtime = (minutes: number) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ""}`.trim()
    : `${minutes}m`;

/** Year, kind, seasons, runtime — the line TMDB can fill in and you never edit. */
export const itemFacts = (detail: ItemDetail) => {
  const { meta } = detail;
  return [
    detail.year ?? "—",
    detail.type === "show" ? "series" : "film",
    detail.type === "show" && meta?.seasons
      ? `${meta.seasons} season${meta.seasons === 1 ? "" : "s"}${meta.episodes ? `, ${meta.episodes} eps` : ""}`
      : null,
    meta?.runtime ? `${runtime(meta.runtime)}${detail.type === "show" ? "/ep" : ""}` : null,
  ].filter(Boolean);
};
