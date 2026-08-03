import Dialog from "@/components/ui/dialog";
import {
  CloseButton,
  Footer,
  Head,
  ScoreChips,
  Section,
  StatusSeg,
  TagBox,
  Verdict,
} from "@/components/archive/item-fields";
import { STATUSES_FOR } from "@/components/archive/item-facts";
import { useItemDraft } from "@/components/archive/use-item-draft";
import { api } from "@/lib/api";

/** A film is one sitting: where it stands, what you made of it, what you filed it under. */
export default function FilmDialog({
  id,
  onClose,
  onChanged,
}: {
  id: number;
  onClose: () => void;
  /** Fires when the archive actually changed, so the grid behind can catch up. */
  onChanged: () => void;
}) {
  const { detail, draft, loading, error, busy, dirty, edit, run, reload, save, remove } =
    useItemDraft(id);

  const done = () => {
    onChanged();
    onClose();
  };

  /** Imported rows carry a tmdbKey and nothing else; this fills the rest in. */
  const refresh = () => {
    if (detail?.tmdbKey) run(() => api.meta.refresh(detail.tmdbKey!), reload);
  };

  // Digits score it and Enter saves — unless you are mid-word in the tag box.
  const onKeyDown = (event: React.KeyboardEvent) => {
    // A focused control owns its own Enter — the shortcut is for the dialog at rest.
    const tag = (event.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "BUTTON") return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (dirty) save(done);
    } else if (/^[0-9]$/.test(event.key) && draft && draft.status !== "watchlist") {
      edit({ score: event.key === "0" ? 10 : Number(event.key) });
    }
  };

  return (
    <Dialog open onClose={onClose} label="Film">
      <div className="relative" onKeyDown={onKeyDown}>
        <CloseButton onClick={onClose} />

        {!detail || !draft ? (
          <p className="px-4.5 py-16 text-center text-[13px] text-ink-2">
            {loading ? "Loading…" : (error ?? "That title could not be loaded.")}
          </p>
        ) : (
          // The sheet is tall on a phone and short on a laptop; either way the body scrolls
          // and the footer stays put rather than sliding off the bottom.
          <div className="max-h-[86vh] overflow-y-auto overscroll-contain max-sm:max-h-[88dvh]">
            <Head detail={detail} busy={busy} onRefresh={refresh} />

            <Section label="Status" className="pb-0">
              <StatusSeg
                value={draft.status}
                options={STATUSES_FOR("film")}
                onChange={(status) => edit({ status })}
              />
            </Section>

            {/* Nothing to rate until you have seen it. */}
            {draft.status !== "watchlist" && (
              <>
                <Section label="Did you like it?" className="pb-0">
                  <Verdict value={draft.liked} onChange={(liked) => edit({ liked })} />
                </Section>

                <Section
                  label="Score"
                  aside={
                    draft.score !== null && (
                      <button
                        type="button"
                        onClick={() => edit({ score: null })}
                        className="ml-auto font-mono text-[11px] text-ink-3 transition-colors duration-150 ease-out hover:text-ink"
                      >
                        clear
                      </button>
                    )
                  }
                  className="pb-0"
                >
                  <ScoreChips value={draft.score} onChange={(score) => edit({ score })} />
                </Section>
              </>
            )}

            <Section label="Tags">
              <TagBox tags={draft.tags} onChange={(tags) => edit({ tags })} />
            </Section>

            {error && (
              <p className="px-4.5 pb-3 text-[12.5px] text-danger" role="alert">
                {error}
              </p>
            )}

            <Footer
              busy={busy}
              dirty={dirty}
              onClose={onClose}
              onSave={() => save(done)}
              onRemove={() => remove(done)}
            />
          </div>
        )}
      </div>
    </Dialog>
  );
}
