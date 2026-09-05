import type { Status } from "@reelm/shared";
import { LuBookmark, LuStar, LuThumbsDown, LuThumbsUp } from "react-icons/lu";

import { STATUS_ICONS, STATUS_LABELS, STATUSES_FOR } from "@/lib/item";
import type { Draft } from "@/lib/use-item-draft";
import { Chip } from "@/components/ui/chip";
import { PANEL } from "@/components/ui/panel";
import Section from "@/components/ui/section";
import { ScoreBars, ScoreReadout } from "@/components/take/score";
import TakeDialog from "@/components/title/take-dialog";

/** One list of statuses, in one order, for every place that asks the question. */
const FILM_STATUSES = STATUSES_FOR("film");

/**
 * Closed, your take is one line: what it is on the left, what you scored it on the
 * right. It is a summary, so it takes a summary's room — the form is a dialog now, and
 * a dialog costs the page nothing until you open it.
 */
const PILL = `${PANEL} flex w-full items-center justify-between gap-4 p-4`;

/**
 * Your verdict is information most of the time and a form once in a while, so it reads
 * as information and only becomes a form when you say so — in a dialog, which is what a
 * modal question with a Save and a Cancel actually is. The panel that used to unfold
 * here pushed the cast and the crew down the page every time you opened it, and left
 * the whole page live behind a set of half-committed answers.
 */
export default function MyTake({
  title,
  posterPath,
  draft,
  saved,
  busy,
  dirty,
  error,
  statuses = FILM_STATUSES,
  heading = "My take",
  readOnly = false,
  editing,
  onEditing,
  edit,
  reset,
  onSave,
}: {
  /** The dialog confirms which title it is editing, so it needs both of these. */
  title: string;
  posterPath: string | null;
  draft: Draft;
  /** Which answers this kind of title can give to "where does it stand". */
  statuses?: Status[];
  /** Whose take this is. A friend's page says so rather than claiming it as yours. */
  heading?: string;
  /** Somebody else's take is a reading: no dialog, no blank-state invitation to fill it in. */
  readOnly?: boolean;
  /** What the server currently holds — what the summary shows while you are not editing. */
  saved: Draft;
  busy: boolean;
  dirty: boolean;
  error: string | null;
  /** The page owns this — the hero's menu opens the same dialog this card does. */
  editing: boolean;
  onEditing: (open: boolean) => void;
  edit: (change: Partial<Draft>) => void;
  reset: () => void;
  onSave: () => void;
}) {
  const close = () => {
    reset();
    onEditing(false);
  };

  const save = () => {
    onSave();
    onEditing(false);
  };

  const blank =
    saved.status === "watchlist" &&
    saved.score === null &&
    saved.liked === null &&
    saved.tags.length === 0;

  const StatusIcon = STATUS_ICONS[saved.status];

  return (
    <Section title={heading} className="group/take" icon={<LuStar size={14} strokeWidth={2} />}>
      {blank && readOnly ? (
        <div className={PILL}>
          <Chip tone="muted" icon={<LuBookmark size={11} strokeWidth={2.2} />}>
            Unrecorded
          </Chip>
          <span className="truncate font-mono text-[11px] text-ink-3/80">
            nothing filed against this one
          </span>
        </div>
      ) : blank ? (
        <button
          type="button"
          onClick={() => onEditing(true)}
          className={`${PILL} cursor-pointer text-left outline-none transition-colors duration-150 ease-out hover:border-line focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.995]`}
        >
          <Chip tone="muted" icon={<LuBookmark size={11} strokeWidth={2.2} />}>
            Unrecorded
          </Chip>
          <span className="truncate font-mono text-[11px] text-ink-3/80 transition-colors duration-150 ease-out group-hover/take:text-ink-2">
            Set a status, a score, a verdict
          </span>
        </button>
      ) : (
        <>
          {/* A recorded take is a reading, not a control. It sat under a full-width
              button, so landing anywhere on the line you came to read — the status, the
              score, the bars — put a modal over the page. Editing lives in the hero's
              menu, which is where removing already lived. */}
          <div className={PILL}>
            {/* Where it stands and what you made of it — two labels, one line. */}
            <span className="flex min-w-0 flex-wrap items-center gap-1.5">
              <Chip icon={<StatusIcon size={11} strokeWidth={2.2} />}>
                {STATUS_LABELS[saved.status]}
              </Chip>

              {saved.liked !== null && (
                <Chip
                  icon={
                    saved.liked ? (
                      <LuThumbsUp size={11} strokeWidth={2.2} />
                    ) : (
                      <LuThumbsDown size={11} strokeWidth={2.2} />
                    )
                  }
                >
                  {saved.liked ? "Liked it" : "Didn't like it"}
                </Chip>
              )}
            </span>

            {/* Bars first: the shape of the score reads before the digits do. */}
            <span className="flex flex-none items-center gap-2.5">
              <ScoreBars value={saved.score} tallest={15} className="w-20 max-sm:w-15" />
              <ScoreReadout value={saved.score} size="sm" />
            </span>
          </div>

          {saved.tags.length > 0 && (
            <p className="mt-2.5 px-3.5 font-mono text-[11px] leading-relaxed text-ink-3">
              {saved.tags.join("  ·  ")}
            </p>
          )}
        </>
      )}

      <TakeDialog
        open={editing && !readOnly}
        title={title}
        posterPath={posterPath}
        draft={draft}
        statuses={statuses}
        busy={busy}
        dirty={dirty}
        error={error}
        edit={edit}
        onClose={close}
        onSave={save}
      />
    </Section>
  );
}
