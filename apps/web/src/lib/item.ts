import type { Status } from "@reelm/shared";
import type { IconType } from "react-icons";
import { LuBookmark, LuCircleSlash, LuEye, LuPlay } from "react-icons/lu";

/** What we know about a title without TMDB: status and length. */

export const STATUS_LABELS: Record<Status, string> = {
  watchlist: "Watchlist",
  watching: "Watching",
  watched: "Watched",
  dropped: "Dropped",
};

/** One icon per status. */
export const STATUS_ICONS: Record<Status, IconType> = {
  watchlist: LuBookmark,
  watching: LuPlay,
  watched: LuEye,
  dropped: LuCircleSlash,
};

/**
 * Films: watchlist, watched or dropped. Only shows can be in progress. Watched first, as
 * the most common.
 */
export const STATUSES_FOR = (type: "film" | "show"): Status[] =>
  type === "show"
    ? ["watched", "watching", "watchlist", "dropped"]
    : ["watched", "watchlist", "dropped"];

export const runtime = (minutes: number) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ""}`.trim()
    : `${minutes}m`;
