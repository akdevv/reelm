import type { Status } from "@reelm/shared";
import { LuX } from "react-icons/lu";

import Poster from "@/components/archive/poster";
import type { Draft } from "@/components/archive/use-item-draft";
import {
  DIALOG_CLOSE_CHIP,
  Label,
  PosterWash,
  StatusTiles,
  Verdict,
} from "@/components/common/take-fields";
import { ScorePicker, ScoreReadout } from "@/components/film/score-meter";
import TagInput from "@/components/film/tag-input";
import { Button } from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";

/**
 * Editing your take, in the same dialog the add flow uses to ask the same question.
 *
 * It used to be a panel that unfolded inside the page, which meant the form pushed the
 * cast and the crew down every time you opened it, and the whole page stayed live behind
 * a set of half-committed answers. A dialog is the honest shape: a modal question with a
 * Save and a Cancel, and the page it belongs to holding still underneath.
 */
export default function TakeDialog({
  open,
  title,
  posterPath,
  draft,
  statuses,
  busy,
  dirty,
  error,
  edit,
  onClose,
  onSave,
}: {
  open: boolean;
  title: string;
  posterPath: string | null;
  draft: Draft;
  statuses: Status[];
  busy: boolean;
  dirty: boolean;
  error: string | null;
  edit: (change: Partial<Draft>) => void;
  /** Discards the draft — the caller owns the reset, since it owns the draft. */
  onClose: () => void;
  onSave: () => void;
}) {
  // Nothing to rate until you have seen it.
  const rateable = draft.status !== "watchlist";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      label="Your take"
      className="w-132 overflow-hidden bg-surface/78 backdrop-blur-2xl"
    >
      <div className="relative flex max-h-[88vh] flex-col">
        <PosterWash path={posterPath} className="h-40" />

        <div className="relative min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {/* A real title bar: what the dialog is on the left, the way out on the right,
              a rule under both. "Your take" spent two rounds as a caption floating over
              the artwork — as a heading it needs a line of its own, and the close chip
              stops being a glyph parked in a corner once it has that line to sit in. */}
          <div className="flex items-center justify-between gap-3 border-b border-line-soft/70 px-5 py-3 max-sm:px-4">
            <h2 className="min-w-0 truncate text-[14px] font-medium tracking-[-0.01em] text-ink [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] light:[text-shadow:none]">
              Your take
            </h2>

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close"
              className={DIALOG_CLOSE_CHIP}
            >
              <LuX size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          {/* Which title you are answering for: the poster at a size you can read, and
              the name set as a name. */}
          <div className="flex items-center gap-4 p-5 max-sm:gap-3.5 max-sm:p-4">
            <Poster
              path={posterPath}
              title={title}
              size="w342"
              monogram="text-[20px]"
              className="w-15 flex-none rounded-sm shadow-card ring-1 ring-ink/10 max-sm:w-13"
            />

            {/* The heading is "Your take" — this only says which title you are answering
                for, so it is set below the bar's weight rather than above it. Two lines
                before it clips: a long name broke mid-word at the poster's edge. */}
            <p className="line-clamp-2 min-w-0 flex-1 font-display text-[21px] leading-[1.15] tracking-[-0.01em] text-balance text-ink-2 [text-shadow:0_1px_3px_rgb(0_0_0/0.45)] max-sm:text-[19px] light:[text-shadow:none]">
              {title}
            </p>
          </div>

          {/* No rule between the title and the questions about it: the header bar above
              already divides the dialog once, and a second line turned the poster into a
              banner sitting in its own compartment. */}
          <div className="flex flex-col gap-5 px-5 pt-1 pb-5 max-sm:px-4">
            <div>
              <Label>Status</Label>
              <StatusTiles
                value={draft.status}
                options={statuses}
                disabled={busy}
                onChange={(status) => edit({ status })}
              />
            </div>

            {rateable && (
              <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
                <div>
                  <Label>Verdict</Label>
                  <Verdict
                    value={draft.liked}
                    disabled={busy}
                    onChange={(liked) => edit({ liked })}
                  />
                </div>

                <div>
                  <Label aside={<ScoreReadout value={draft.score} size="sm" />}>Score</Label>
                  <ScorePicker
                    value={draft.score}
                    disabled={busy}
                    onChange={(score) => edit({ score })}
                  />
                </div>
              </div>
            )}

            <div>
              <Label>Tags</Label>
              <TagInput tags={draft.tags} onChange={(tags) => edit({ tags })} />
            </div>
          </div>
        </div>

        {error && (
          <p className="relative flex-none px-5 pt-3 text-[12.5px] text-danger" role="alert">
            {error}
          </p>
        )}

        <div className="relative flex flex-none items-center justify-end gap-2 border-t border-line-soft px-4 py-3">
          <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" disabled={busy || !dirty} onClick={onSave}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
