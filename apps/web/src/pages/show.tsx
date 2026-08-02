import { Link, Navigate, useNavigate, useParams } from "react-router";
import { LuArrowLeft, LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import {
  Footer,
  ScoreChips,
  Section,
  StatusSeg,
  TagBox,
  Verdict,
} from "@/components/archive/item-fields";
import ItemHero from "@/components/archive/item-hero";
import Seasons from "@/components/archive/seasons";
import { useItemDraft } from "@/components/archive/use-item-draft";
import StateShell, { Badge } from "@/components/common/state-shell";
import Loader from "@/components/common/loader";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

/** A show is a film plus the question a film never asks: how far in are you. */
export default function ShowPage() {
  const { id } = useParams();
  const itemId = Number(id);
  const navigate = useNavigate();

  const { detail, draft, loading, error, busy, dirty, edit, run, reload, save, remove } =
    useItemDraft(itemId);

  // The URL only knows a number; the server knows which kind it is. The server wins.
  if (detail && detail.type !== "show") return <Navigate to={`/film/${itemId}`} replace />;

  /** Imported rows carry a tmdbKey and nothing else; this fills the rest in. */
  const refresh = () => {
    if (detail?.tmdbKey) run(() => api.meta.refresh(detail.tmdbKey!), reload);
  };

  const back = () => navigate("/archive");

  return (
    <section className="mx-auto max-w-3xl">
      <title>{detail ? `${detail.title} | Reelm.` : "Show | Reelm."}</title>

      <Link
        to="/archive"
        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-3 outline-none transition-colors duration-150 ease-out hover:text-ink focus-visible:text-ink"
      >
        <LuArrowLeft size={12} strokeWidth={2.2} aria-hidden="true" />
        archive
      </Link>

      {!detail || !draft ? (
        loading ? (
          <div className="flex justify-center py-32">
            <Loader size={22} text="loading" />
          </div>
        ) : (
          <StateShell
            art={
              <Badge
                icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />}
              />
            }
            title="Couldn't load this title"
            hint={error ?? "It may have been removed from your archive."}
          >
            <Button variant="secondary" onClick={reload}>
              <LuRotateCw size={14} aria-hidden="true" />
              Try again
            </Button>
          </StateShell>
        )
      ) : (
        <article className="mt-3.5 overflow-hidden rounded-md border border-line bg-surface animate-[rise_260ms_var(--ease-out)_backwards]">
          <ItemHero detail={detail} busy={busy} onRefresh={refresh} />

          <Section label="Status" className="pb-0">
            <StatusSeg
              value={draft.status}
              options={["watchlist", "watching", "watched", "dropped"]}
              onChange={(status) => edit({ status })}
            />
          </Section>

          <Seasons detail={detail} busy={busy} run={run} onWritten={reload} />

          {draft.status !== "watchlist" && (
            <>
              <Section label="Did you like it?" className="pb-0">
                <Verdict value={draft.liked} onChange={(liked) => edit({ liked })} />
              </Section>

              <Section
                label="Score"
                className="pb-0"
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
            closeLabel="Back"
            onClose={back}
            onSave={() => save()}
            onRemove={() => remove(back)}
          />
        </article>
      )}
    </section>
  );
}
