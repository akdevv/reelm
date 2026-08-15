import type { Status } from "@reelm/shared";

import type { Draft } from "@/lib/use-item-draft";
import { ScorePicker, ScoreReadout } from "@/components/take/score";
import StatusTiles from "@/components/take/status-tiles";
import Verdict from "@/components/take/verdict";
import FieldLabel from "@/components/ui/label";
import TagInput from "@/components/ui/tag-input";

/**
 * The questions the app asks about a title, in one place.
 *
 * Two dialogs ask them — the one that adds a title and the one that edits your take on it
 * — and they are the same questions, so this is the same form rather than two copies that
 * drift. They differ only in what surrounds it, so the padding belongs to the caller.
 */
export default function TakeForm({
  draft,
  statuses,
  busy,
  onChange,
}: {
  draft: Draft;
  /** Which answers this kind of title can give to "where does it stand". */
  statuses: Status[];
  busy?: boolean;
  onChange: (patch: Partial<Draft>) => void;
}) {
  // Nothing to rate until you have seen it.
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

      {/* Nothing to rate until you have seen it — both bays simply aren't there. */}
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

      {/* Last, and never gated on status — how you file something is worth saying about a
          title you have only queued up, which a score is not. */}
      <div>
        <FieldLabel>Tags</FieldLabel>
        <TagInput tags={draft.tags} onChange={(tags) => onChange({ tags })} />
      </div>
    </div>
  );
}
