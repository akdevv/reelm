import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import { STATUSES_FOR } from "@/components/archive/item-facts";
import { useItemDraft } from "@/components/archive/use-item-draft";
import {
  Bone,
  CastSkeleton,
  FactsSkeleton,
  FilmCast,
  FilmCrew,
  FilmFacts,
  FilmHero,
  FilmOverview,
  FilmTake,
  HeadSkeleton,
  LinesSkeleton,
  Seasons,
} from "@/components/film";
import ConfirmDialog from "@/components/common/confirm-dialog";
import StateShell, { Badge } from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { titlePath } from "@/components/archive/item-path";
import { showTmdbId } from "@/lib/tmdb";

/** The one answer a film never has to give: you can be part-way through a show. */
const SHOW_STATUSES = STATUSES_FOR("show");

/** A show is a film plus the question a film never asks: how far in are you. */
export default function ShowPage() {
  const { id } = useParams();
  const itemId = Number(id);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const { detail, draft, loading, error, busy, dirty, edit, reset, run, reload, save, remove } =
    useItemDraft(itemId);

  // The archive answers first and TMDB fills in behind it, so the page never waits on
  // the slower of the two. No key (a manual entry) means no second call at all.
  const tmdbId = showTmdbId(detail?.tmdbKey);
  const { data: show, loading: showLoading } = useApi(
    (signal) => (tmdbId ? api.tmdb.show(tmdbId, signal) : Promise.resolve(null)),
    [tmdbId],
  );

  // The URL only knows a number; the server knows which kind it is. The server wins.
  if (detail && detail.type !== "show") return <Navigate to={titlePath("film", itemId)} replace />;

  /** Imported rows carry a tmdbKey and nothing else; this fills the rest in. */
  const refresh = () => {
    if (detail?.tmdbKey) run(() => api.meta.refresh(detail.tmdbKey!), reload);
  };

  const back = () => navigate("/archive");

  return (
    <section className="mx-auto max-w-6xl">
      <title>{detail ? `${detail.title} | Reelm.` : "Show | Reelm."}</title>

      {!detail || !draft ? (
        loading ? (
          <PageSkeleton />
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
        <article className="animate-[rise_260ms_var(--ease-out)_backwards]">
          <FilmHero
            detail={detail}
            film={show}
            loading={showLoading}
            busy={busy}
            onRefresh={refresh}
            onEdit={() => setEditing(true)}
            onRemove={() => setConfirming(true)}
          />

          <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px] max-sm:mt-8">
            {/* The film page's order, with the one section a film has no use for wedged
                where it belongs: how far in you are is part of your take, so it sits
                directly under it rather than down with the credits. */}
            <div className="flex min-w-0 flex-col gap-10 max-sm:gap-8">
              <FilmOverview detail={detail} film={show} loading={showLoading} />

              <FilmTake
                title={detail.title}
                posterPath={detail.meta?.posterPath ?? null}
                draft={draft}
                saved={{
                  status: detail.status,
                  liked: detail.liked,
                  score: detail.score,
                  tags: detail.tags,
                }}
                statuses={SHOW_STATUSES}
                busy={busy}
                dirty={dirty}
                error={error}
                editing={editing}
                onEditing={setEditing}
                edit={edit}
                reset={reset}
                onSave={() => save()}
              />

              {/* Seasons commit on the toggle rather than on Save — the server re-derives
                  the item's status from them, which is why this reloads after. */}
              <Seasons detail={detail} busy={busy} run={run} onWritten={reload} />

              <FilmCast film={show} loading={showLoading} />
              <FilmCrew film={show} loading={showLoading} />
            </div>

            <aside className="lg:sticky lg:top-22 lg:order-last lg:self-start">
              <FilmFacts detail={detail} film={show} loading={showLoading} />
            </aside>
          </div>

          {/* Removing a title is not part of editing your take, so it does not live in
              that dialog — it is a page-level action with a page-level confirmation. */}
          <ConfirmDialog
            open={confirming}
            busy={busy}
            title={`Remove ${detail.title}?`}
            body="It leaves your archive for good, along with your status, score and tags."
            confirmLabel="Remove"
            onCancel={() => setConfirming(false)}
            onConfirm={() => remove(back)}
          />
        </article>
      )}
    </section>
  );
}

/** The first paint, before the archive has even said what the title is. */
function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading title" className="relative -mt-5 sm:-mt-12">
      {/* Mirrors the hero exactly, bleed and all, so the real thing lands where this sat. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/2 h-[600px] w-screen -translate-x-1/2 animate-pulse bg-linear-to-b from-surface to-canvas max-sm:h-[430px]"
      />

      <div className="relative flex items-end gap-7 pt-58 max-sm:flex-col max-sm:items-start max-sm:gap-4 max-sm:pt-38">
        <Bone className="aspect-2/3 w-46 flex-none rounded-sm max-sm:w-30" />
        <div className="flex-1 pb-1.5 max-sm:w-full max-sm:pb-0">
          <Bone className="h-11 w-2/3 max-sm:h-8 max-sm:w-4/5" />
          <Bone className="mt-4 h-3 w-40 max-sm:mt-3" />
          <Bone className="mt-5 h-9 w-24 rounded-[8px] max-sm:mt-4" />
        </div>
      </div>

      {/* Four headed blocks and a rail — one more than a film, for the seasons. */}
      <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px] max-sm:mt-8">
        <div className="flex min-w-0 flex-col gap-10 max-sm:gap-8">
          <div>
            <HeadSkeleton />
            <LinesSkeleton />
          </div>
          <div>
            <HeadSkeleton />
            <Bone className="h-15 w-full rounded-md" />
          </div>
          <div>
            <HeadSkeleton />
            <Bone className="h-7 w-64 max-w-full rounded-[5px]" />
          </div>
          <div>
            <HeadSkeleton />
            <CastSkeleton />
          </div>
        </div>

        <div>
          <HeadSkeleton />
          <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
            <FactsSkeleton cells={6} />
          </dl>
        </div>
      </div>
    </div>
  );
}
