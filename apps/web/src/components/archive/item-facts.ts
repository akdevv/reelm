import type { ItemDetail, Status } from "@reelm/shared";
import type { IconType } from "react-icons";
import { LuBookmark, LuCircleSlash, LuEye, LuPlay } from "react-icons/lu";

export const STATUS_LABELS: Record<Status, string> = {
  watchlist: "Watchlist",
  watching: "Watching",
  watched: "Watched",
  dropped: "Dropped",
};

/** One mark per status, so a glance at a chip lands before the word does. */
export const STATUS_ICONS: Record<Status, IconType> = {
  watchlist: LuBookmark,
  watching: LuPlay,
  watched: LuEye,
  dropped: LuCircleSlash,
};

/**
 * A film is on the list, seen, or abandoned; only a show can be part-way through.
 *
 * Watched leads, because it is both the default and the answer most titles get — the
 * first option in a row is where the eye starts, and it should start on the likely one.
 */
export const STATUSES_FOR = (type: "film" | "show"): Status[] =>
  type === "show"
    ? ["watched", "watching", "watchlist", "dropped"]
    : ["watched", "watchlist", "dropped"];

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
