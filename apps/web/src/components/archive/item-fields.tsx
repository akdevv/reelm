import { useState } from "react";
import type { ReactNode } from "react";
import type { ItemDetail, Status } from "@reelm/shared";

import { LuDownload, LuThumbsDown, LuThumbsUp, LuX } from "react-icons/lu";

import { itemFacts } from "@/components/archive/item-facts";
import Poster from "@/components/archive/poster";
import { Button } from "@/components/ui/button";
import { posterUrl } from "@/lib/api";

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

/** Transparent, because it floats over the poster wash rather than a flat header. */
export function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="absolute top-3 right-3 z-10 grid size-7 place-items-center rounded-[6px] text-ink-3 max-sm:top-4 max-sm:size-9 outline-none transition-[color,background-color,transform] duration-150 ease-out hover:bg-raised hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94]"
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
  const facts = itemFacts(detail);

  // The poster doubles as the room's light: blown up, blurred, and faded into the surface.
  // TMDB gives us no backdrop, and this reads warmer than a flat header ever did.
  const wash = posterUrl(meta?.posterPath ?? null, "w185");

  return (
    <div className="relative overflow-hidden">
      {wash && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-44">
          <img
            src={wash}
            alt=""
            className="size-full scale-150 object-cover opacity-40 blur-2xl saturate-150 transform-gpu"
          />
          <div className="absolute inset-0 bg-linear-to-b from-surface/50 via-surface/85 to-surface" />
        </div>
      )}

      <div className="relative flex items-start gap-4 px-4.5 pt-5 max-sm:gap-3.5 max-sm:pt-7">
        <Poster
          path={meta?.posterPath ?? null}
          title={detail.title}
          size="w185"
          monogram="text-[22px]"
          className="w-25 flex-none rounded-sm border border-line-soft shadow-card max-sm:w-20"
        />

        <div className="min-w-0 flex-1 pr-8">
          <h2 className="font-display text-[27px] leading-[1.12] tracking-tight text-ink max-sm:text-[22px]">
            {detail.title}
          </h2>
          <p className="mt-1.5 font-mono text-[11.5px] tracking-wide text-ink-3">
            {facts.join(" · ")}
          </p>

          {detail.genres.length > 0 && (
            <p className="mt-2 font-mono text-[11px] tracking-wide text-ink-2/80 uppercase">
              {detail.genres.join(" / ")}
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
      className="inline-flex rounded-sm border border-line-soft bg-canvas p-0.5 max-sm:flex max-sm:w-full"
    >
      {options.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={value === status}
          onClick={() => onChange(status)}
          className={`rounded-[6px] px-2.5 py-1 text-[13px] whitespace-nowrap outline-none max-sm:h-9 max-sm:flex-1 max-sm:px-1 transition-[color,background-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.96] ${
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
    "flex items-center justify-center gap-2 rounded-[7px] border px-3 py-1.75 text-[13px] outline-none transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] max-sm:h-11 max-sm:flex-1";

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
    // Ten chips in a phone-wide row are 28px each — thumb-sized means two rows of five.
    <div className="grid grid-cols-10 gap-1 max-sm:grid-cols-5 max-sm:gap-1.5">
      {Array.from({ length: 10 }, (_, index) => index + 1).map((score) => (
        <button
          key={score}
          type="button"
          aria-pressed={value === score}
          aria-label={`Score ${score}`}
          onClick={() => onChange(value === score ? null : score)}
          className={`h-8 rounded-[6px] border font-mono text-[12px] outline-none max-sm:h-11 max-sm:text-[14px] transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.94] ${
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
  closeLabel = "Close",
}: {
  busy: boolean;
  dirty: boolean;
  onRemove: () => void;
  onClose: () => void;
  onSave: () => void;
  /** A page leaves rather than closes, so it says so. */
  closeLabel?: string;
}) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="sticky bottom-0 flex items-center gap-2 border-t border-line-soft bg-surface px-4.5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
        <p className="min-w-0 flex-1 text-[13px] text-ink-2 max-sm:text-[12.5px]">
          Remove from the archive for good?
        </p>
        <Button
          variant="outline"
          size="sm"
          className="max-sm:h-11"
          disabled={busy}
          onClick={() => setConfirming(false)}
        >
          Cancel
        </Button>
        <Button
          variant="danger"
          size="sm"
          className="max-sm:h-11"
          disabled={busy}
          onClick={onRemove}
        >
          Remove
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 border-t border-line-soft px-4.5 py-3.5">
      <Button
        variant="ghost"
        size="sm"
        className="max-sm:h-11"
        disabled={busy}
        onClick={() => setConfirming(true)}
      >
        Remove
      </Button>
      {/* Close is what the backdrop, the handle and Escape already do — the phone keeps Save. */}
      <Button
        variant="outline"
        size="sm"
        className="ml-auto max-sm:hidden"
        disabled={busy}
        onClick={onClose}
      >
        {closeLabel}
      </Button>
      <Button
        size="sm"
        className="max-sm:ml-auto max-sm:h-11 max-sm:px-8"
        disabled={busy || !dirty}
        onClick={onSave}
      >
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
            className="px-0.5 leading-none text-ink-3 transition-colors duration-150 ease-out hover:text-danger max-sm:px-1.5 max-sm:py-1"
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
        // 16px on phones: anything smaller and iOS Safari zooms the page on focus.
        className="min-w-28 flex-1 bg-transparent px-1 py-0.5 text-[13px] text-ink outline-none placeholder:text-ink-3 max-sm:py-1.5 max-sm:text-[16px]"
      />
    </div>
  );
}
