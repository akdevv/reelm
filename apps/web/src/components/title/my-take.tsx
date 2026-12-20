import type { ItemType, Status } from "@reelm/shared";
import { Link } from "react-router";
import { LuBookmark, LuCalendar, LuStar, LuThumbsDown, LuThumbsUp } from "react-icons/lu";

import { STATUS_ICONS, STATUS_LABELS, STATUSES_FOR } from "@/lib/item";
import type { Draft } from "@/lib/use-item-draft";
import { Chip } from "@/components/ui/chip";
import { PANEL } from "@/components/ui/panel";
import Section from "@/components/ui/section";
import { ScoreBars, ScoreReadout } from "@/components/take/score";
import TakeDialog from "@/components/title/take-dialog";

/** Statuses in one order, everywhere. */
const FILM_STATUSES = STATUSES_FOR("film");

/** Your take, closed: status on the left, score on the right. */
const TAG = "rounded-full border border-line-soft px-2.5 py-0.5 font-mono text-[11px] text-ink-2";

const PILL = `${PANEL} flex w-full items-center justify-between gap-4 p-4`;

/** Your take reads as information; editing happens in a dialog. */
export default function MyTake({
  title,
  posterPath,
  draft,
  saved,
  kind,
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
  /** The dialog names the title it edits. */
  title: string;
  posterPath: string | null;
  draft: Draft;
  kind: ItemType;
  /** The statuses this kind of title can have. */
  statuses?: Status[];
  /** Whose take this is. */
  heading?: string;
  /** Someone else's take: read-only, no empty-state prompt. */
  readOnly?: boolean;
  /** What the server holds, shown while not editing. */
  saved: Draft;
  busy: boolean;
  dirty: boolean;
  error: string | null;
  /** Owned by the page: the hero menu opens the same dialog. */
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
    saved.tags.length === 0 &&
    !saved.note;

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
          {/* Read-only here; editing is in the hero's menu. */}
          <div className={PILL}>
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

            <span className="flex flex-none items-center gap-2.5">
              <ScoreBars value={saved.score} tallest={15} className="w-20 max-sm:w-15" />
              <ScoreReadout value={saved.score} size="sm" />
            </span>
          </div>

          {(saved.watchedOn || saved.tags.length > 0) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2 px-1">
              {saved.watchedOn && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
                  <LuCalendar size={11} aria-hidden="true" />
                  {formatDay(saved.watchedOn)}
                </span>
              )}
              {/* Each tag links to the archive filtered by it. */}
              {saved.tags.map((tag) =>
                // On a friend's page the link would open your archive, so it's a plain
                // label.
                readOnly ? (
                  <span key={tag} className={TAG}>
                    #{tag}
                  </span>
                ) : (
                  <Link
                    key={tag}
                    to={`/archive?tag=${encodeURIComponent(tag)}`}
                    className={`${TAG} outline-none transition-colors duration-150 ease-out hover:border-line hover:text-ink focus-visible:ring-2 focus-visible:ring-accent/40`}
                  >
                    #{tag}
                  </Link>
                ),
              )}
            </div>
          )}

          {saved.note && (
            <blockquote className="mt-3 border-l-2 border-accent/40 pl-3.5 text-[14px] leading-relaxed whitespace-pre-line text-ink-2">
              {saved.note}
            </blockquote>
          )}
        </>
      )}

      <TakeDialog
        open={editing && !readOnly}
        title={title}
        posterPath={posterPath}
        draft={draft}
        kind={kind}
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

/** "12 Mar 2026", read as a calendar day so time zones can't shift it. */
const formatDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
