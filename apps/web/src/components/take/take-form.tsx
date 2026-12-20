import type { ItemType, Status } from "@reelm/shared";

import type { Draft } from "@/lib/use-item-draft";
import { ScorePicker, ScoreReadout } from "@/components/take/score";
import StatusTiles from "@/components/take/status-tiles";
import Verdict from "@/components/take/verdict";
import FieldLabel from "@/components/ui/label";
import TagInput from "@/components/ui/tag-input";
import DayField from "@/components/take/day-field";

/**
 * The questions about a title, shared by the add and edit dialogs. Padding belongs to the
 * caller.
 */
export default function TakeForm({
  draft,
  kind,
  statuses,
  busy,
  onChange,
}: {
  draft: Draft;
  /** Only films get a date here; shows are dated per episode. */
  kind: ItemType;
  /** The statuses this kind of title can have. */
  statuses: Status[];
  busy?: boolean;
  onChange: (patch: Partial<Draft>) => void;
}) {
  // Nothing to rate until you've seen it.
  const rateable = draft.status !== "watchlist";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <FieldLabel>Status</FieldLabel>
        <StatusTiles
          value={draft.status}
          options={statuses}
          disabled={busy}
          onChange={(status) => onChange({ status })}
        />
      </div>

      {rateable && (
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
          <div>
            <FieldLabel>Verdict</FieldLabel>
            <Verdict
              value={draft.liked}
              disabled={busy}
              onChange={(liked) => onChange({ liked })}
            />
          </div>

          <div>
            <FieldLabel aside={<ScoreReadout value={draft.score} size="sm" />}>Score</FieldLabel>
            <ScorePicker
              value={draft.score}
              disabled={busy}
              onChange={(score) => onChange({ score })}
            />
          </div>
        </div>
      )}

      {kind === "film" && draft.status === "watched" && (
        <div>
          <FieldLabel aside={<span className="text-[11.5px] text-ink-3">optional</span>}>
            Watched on
          </FieldLabel>
          <DayField
            value={draft.watchedOn}
            disabled={busy}
            onChange={(watchedOn) => onChange({ watchedOn })}
          />
        </div>
      )}

      <div>
        <FieldLabel aside={<span className="text-[11.5px] text-ink-3">just for you</span>}>
          Note
        </FieldLabel>
        <textarea
          value={draft.note}
          onChange={(event) => onChange({ note: event.target.value })}
          disabled={busy}
          rows={3}
          maxLength={2000}
          placeholder="Who you watched it with, what stuck, where you were…"
          className="block w-full resize-y rounded-sm border border-line bg-canvas/40 px-3 py-2.5 text-[13.5px] leading-relaxed text-ink outline-none transition-colors duration-150 ease-out placeholder:text-ink-3/70 focus:border-ink-3 disabled:opacity-60 light:bg-surface"
        />
      </div>

      {/* Tags show for every status, unlike score. */}
      <div>
        <FieldLabel>Tags</FieldLabel>
        <TagInput tags={draft.tags} onChange={(tags) => onChange({ tags })} />
      </div>
    </div>
  );
}
