import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import { useItemDraft } from "@/components/archive/use-item-draft";
import {
  Bone,
  CastSkeleton,
  FactsSkeleton,
  HeadSkeleton,
  LinesSkeleton,
  FilmCast,
  FilmCrew,
  FilmFacts,
  FilmHero,
  FilmOverview,
  FilmTake,
} from "@/components/film";
import ConfirmDialog from "@/components/common/confirm-dialog";
import StateShell, { Badge } from "@/components/common/state-shell";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";
import { titlePath } from "@/components/archive/item-path";
import { filmTmdbId } from "@/lib/tmdb";

/** A film is one sitting: where it stands, what you made of it, what you filed it under. */
export default function FilmPage() {
  const { id } = useParams();
  const itemId = Number(id);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const { detail, draft, loading, error, busy, dirty, edit, reset, run, reload, save, remove } =
    useItemDraft(itemId);

  // The archive answers first and TMDB fills in behind it, so the page never waits on
  // the slower of the two. No key (a manual entry) means no second call at all.
  const tmdbId = filmTmdbId(detail?.tmdbKey);
  const { data: film, loading: filmLoading } = useApi(
    (signal) => (tmdbId ? api.tmdb.film(tmdbId, signal) : Promise.resolve(null)),
    [tmdbId],
  );

  // The URL only knows a number; the server knows which kind it is. The server wins.
  if (detail && detail.type !== "film") return <Navigate to={titlePath("show", itemId)} replace />;

  /** Imported rows carry a tmdbKey and nothing else; this fills the rest in. */
  const refresh = () => {
    if (detail?.tmdbKey) run(() => api.meta.refresh(detail.tmdbKey!), reload);
  };

  const back = () => navigate("/archive");

  return (
    <section className="mx-auto max-w-6xl">
      <title>{detail ? `${detail.title} | Reelm.` : "Film | Reelm."}</title>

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
            film={film}
            loading={filmLoading}
            busy={busy}
            onRefresh={refresh}
            onEdit={() => setEditing(true)}
            onRemove={() => setConfirming(true)}
          />

          <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px] max-sm:mt-8">
            {/* The main column reads in the order you'd tell someone about the film:
                what it's about, what you made of it, then who made it. Yours sits second
                because it answers the synopsis. */}
            <div className="flex min-w-0 flex-col gap-10 max-sm:gap-8">
              <FilmOverview detail={detail} film={film} loading={filmLoading} />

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
                busy={busy}
                dirty={dirty}
                error={error}
                editing={editing}
                onEditing={setEditing}
                edit={edit}
                reset={reset}
                onSave={() => save()}
              />

              <FilmCast film={film} loading={filmLoading} />
              <FilmCrew film={film} loading={filmLoading} />
            </div>

            {/* The spec sheet keeps to the rail and follows you down the page — reference
                you glance at, not prose you read. It carries its own header, so it starts
                level with the first section beside it. */}
            <aside className="lg:sticky lg:top-22 lg:order-last lg:self-start">
              <FilmFacts detail={detail} film={film} loading={filmLoading} />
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
        className="pointer-events-none absolute -top-20 left-1/2 h-150 w-screen -translate-x-1/2 animate-pulse bg-linear-to-b from-surface to-canvas max-sm:h-107"
      />

      <div className="relative flex items-end gap-7 pt-58 max-sm:flex-col max-sm:items-start max-sm:gap-4 max-sm:pt-38">
        <Bone className="aspect-2/3 w-46 flex-none rounded-sm max-sm:w-30" />
        <div className="flex-1 pb-1.5 max-sm:w-full max-sm:pb-0">
          <Bone className="h-11 w-2/3 max-sm:h-8 max-sm:w-4/5" />
          <Bone className="mt-4 h-3 w-40 max-sm:mt-3" />
          <Bone className="mt-5 h-9 w-24 rounded-sm max-sm:mt-4" />
        </div>
      </div>

      {/* Three headed blocks and a rail — the page's outline, nothing inside it. */}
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
