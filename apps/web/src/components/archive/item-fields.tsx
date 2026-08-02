import { useState } from "react";
import type { ReactNode } from "react";
import type { ItemDetail, Status } from "@reelm/shared";

import { LuDownload, LuThumbsDown, LuThumbsUp, LuX } from "react-icons/lu";

import Poster from "@/components/archive/poster";
import { Button } from "@/components/ui/button";

const runtime = (minutes: number) =>
  minutes >= 60
    ? `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}m` : ""}`.trim()
    : `${minutes}m`;

const STATUS_LABELS: Record<Status, string> = {
  watchlist: "Watchlist",
  watching: "Watching",
  watched: "Watched",
  dropped: "Dropped",
};

export function Label({ children }: { children: ReactNode }) {
  return <div className="font-mono text-[11px] text-ink-3">{children}</div>;
}

export function Section({
  label,
  aside,
  children,
  className = "",
}: {
  label: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`px-4.5 py-4 ${className}`}>
      <div className="mb-2.5 flex items-center gap-3">
        <Label>{label}</Label>
        {aside}
      </div>
      {children}
    </div>
  );
}

export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="absolute top-3 right-3 z-10 grid size-7 place-items-center rounded-[6px] bg-surface text-ink-3 outline-none transition-[color,background-color,transform] duration-150 ease-out hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94]"
    >
      <LuX size={14} strokeWidth={2.4} aria-hidden="true" />
    </button>
  );
}

/** Poster, title, the facts TMDB knows, and the blurb. Identical for both types. */
export function Head({
  detail,
  busy,
  onRefresh,
}: {
  detail: ItemDetail;
  busy: boolean;
  onRefresh: () => void;
}) {
  const { meta } = detail;
  const facts = [
    detail.year ?? "—",
    detail.type === "show" ? "series" : "film",
    detail.type === "show" && meta?.seasons
      ? `${meta.seasons} season${meta.seasons === 1 ? "" : "s"}${meta.episodes ? `, ${meta.episodes} eps` : ""}`
      : null,
    meta?.runtime ? `${runtime(meta.runtime)}${detail.type === "show" ? "/ep" : ""}` : null,
  ].filter(Boolean);

  return (
    <div className="flex items-start gap-3.5 px-4.5 pt-4.5">
      <Poster
        path={meta?.posterPath ?? null}
        title={detail.title}
        size="w185"
        monogram="text-[22px]"
        className="w-23 flex-none rounded-sm border border-line-soft"
      />

      <div className="min-w-0 flex-1 pr-8">
        <h2 className="text-[17px] leading-snug font-semibold tracking-tight text-ink">
          {detail.title}
        </h2>
        <p className="mt-0.5 font-mono text-[12px] text-ink-3">{facts.join(" · ")}</p>

        {detail.genres.length > 0 && (
          <p className="mt-2 flex flex-wrap gap-1.5">
            {detail.genres.map((genre) => (
              <span
                key={genre}
                className="rounded-[4px] border border-line-soft bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-ink-2"
              >
                {genre}
              </span>
            ))}
          </p>
        )}

        {meta?.overview && (
          <p className="mt-2.5 line-clamp-4 text-[12.5px] leading-relaxed text-ink-2">
            {meta.overview}
          </p>
        )}

        {/* An imported row knows its TMDB key but nothing else — poster, runtime and
            seasons all arrive with the metadata, so offer to go and get it. */}
        {!meta && detail.tmdbKey && (
          <button
            type="button"
            disabled={busy}
            onClick={onRefresh}
            className="mt-2.5 flex items-center gap-1.5 rounded-[6px] border border-line-soft px-2 py-1 font-mono text-[11px] text-ink-2 outline-none transition-colors duration-150 ease-out hover:border-line hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 disabled:opacity-50"
          >
            <LuDownload size={11} strokeWidth={2.2} aria-hidden="true" />
            {busy ? "fetching…" : "fetch details from TMDB"}
          </button>
        )}
      </div>
    </div>
  );
}

export function StatusSeg({
  value,
  options,
  onChange,
}: {
  value: Status;
  options: Status[];
  onChange: (status: Status) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Status"
      className="inline-flex rounded-sm border border-line-soft bg-canvas p-0.5"
    >
      {options.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          onClick={() => onChange(status)}
          className={`rounded-[6px] px-2.5 py-1 text-[13px] whitespace-nowrap outline-none transition-[color,background-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96] ${
            value === status ? "bg-raised text-accent-text" : "text-ink-2 hover:text-ink"
          }`}
        >
          {STATUS_LABELS[status]}
        </button>
      ))}
    </div>
  );
}

export function Verdict({
  value,
  onChange,
}: {
  value: boolean | null;
  onChange: (liked: boolean | null) => void;
}) {
  const base =
    "flex items-center gap-2 rounded-[7px] border px-3 py-1.75 text-[13px] outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97]";

  return (
    <div className="flex gap-1.5">
      <button
        type="button"
        aria-pressed={value === true}
        onClick={() => onChange(value === true ? null : true)}
        className={`${base} ${
          value === true
            ? "border-accent/40 bg-accent-wash text-accent-text"
            : "border-line-soft bg-canvas text-ink-2 hover:text-ink"
        }`}
      >
        <LuThumbsUp size={13} strokeWidth={2} aria-hidden="true" />
        Liked
      </button>
      <button
        type="button"
        aria-pressed={value === false}
        onClick={() => onChange(value === false ? null : false)}
        className={`${base} ${
          value === false
            ? "border-danger/40 bg-danger/10 text-danger"
            : "border-line-soft bg-canvas text-ink-2 hover:text-ink"
        }`}
      >
        <LuThumbsDown size={13} strokeWidth={2} aria-hidden="true" />
        Didn't
      </button>
    </div>
  );
}

export function ScoreChips({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (score: number | null) => void;
}) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
        <button
          key={score}
          type="button"
          aria-pressed={value === score}
          aria-label={`Score ${score}`}
          onClick={() => onChange(value === score ? null : score)}
          className={`h-8 flex-1 rounded-[6px] border font-mono text-[12px] outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] ${
            value === score
              ? "border-accent bg-accent font-medium text-accent-ink"
              : "border-line-soft bg-canvas text-ink-2 hover:text-ink"
          }`}
        >
          {score}
        </button>
      ))}
    </div>
  );
}

/** Nothing is deleted until the second press — the confirmation takes over the bar. */
export function Footer({
  busy,
  dirty,
  onRemove,
  onClose,
  onSave,
}: {
  busy: boolean;
  dirty: boolean;
  onRemove: () => void;
  onClose: () => void;
  onSave: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-2 border-t border-line-soft px-4.5 py-3.5">
        <p className="min-w-0 flex-1 text-[13px] text-ink-2">Remove from the archive for good?</p>
        <Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirming(false)}>
          Cancel
        </Button>
        <Button variant="danger" size="sm" disabled={busy} onClick={onRemove}>
          Remove
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 border-t border-line-soft px-4.5 py-3.5">
      <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirming(true)}>
        Remove
      </Button>
      <Button variant="outline" size="sm" className="ml-auto" disabled={busy} onClick={onClose}>
        Close
      </Button>
      <Button size="sm" disabled={busy || !dirty} onClick={onSave}>
        {busy ? "Saving…" : "Save"}
      </Button>
    </div>
  );
}

/** Type and Enter to add, × or Backspace on an empty box to remove. */
export function TagBox({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [typed, setTyped] = useState("");

  const add = () => {
    const tag = typed.trim().toLowerCase().replace(/\s+/g, "-");
    if (tag && !tags.includes(tag)) onChange([...tags, tag]);
    setTyped("");
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-[7px] border border-line-soft bg-canvas p-1.5 transition-colors duration-150 ease-out focus-within:border-line">
      {tags.map((tag) => (
        <span
          key={tag}
          className="inline-flex items-center gap-1.5 rounded-[5px] border border-line-soft bg-raised py-0.75 pr-1 pl-1.75 font-mono text-[12px] text-ink-2"
        >
          {tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() => onChange(tags.filter((value) => value !== tag))}
            className="px-0.5 leading-none text-ink-3 transition-colors duration-150 ease-out hover:text-danger"
          >
            ×
          </button>
        </span>
      ))}

      <input
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            // The dialog saves on Enter; adding a tag must not also close it.
            event.preventDefault();
            event.stopPropagation();
            add();
          } else if (event.key === "Backspace" && !typed && tags.length) {
            onChange(tags.slice(0, -1));
          }
        }}
        placeholder="add a tag…"
        aria-label="Add a tag"
        autoComplete="off"
        spellCheck={false}
        className="min-w-28 flex-1 bg-transparent px-1 py-0.5 text-[13px] text-ink outline-none placeholder:text-ink-3"
      />
    </div>
  );
}
