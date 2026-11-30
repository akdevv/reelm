import type { ItemType } from "@reelm/shared";
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { LuRotateCw, LuTriangleAlert } from "react-icons/lu";

import ConfirmDialog from "@/components/common/confirm-dialog";
import AddToListDialog from "@/components/lists/add-to-list-dialog";
import StateShell, { Badge } from "@/components/common/state-shell";
import Cast from "@/components/title/cast";
import Crew from "@/components/title/crew";
import Details from "@/components/title/details";
import TitleHero from "@/components/title/hero";
import MyTake from "@/components/title/my-take";
import NotYours from "@/components/title/not-yours";
import PageSkeleton from "@/components/title/page-skeleton";
import Seasons from "@/components/title/seasons";
import Synopsis from "@/components/title/synopsis";
import WhereToWatch from "@/components/title/where-to-watch";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { STATUSES_FOR } from "@/lib/item";
import { archivePath, titlePath } from "@/lib/paths";
import { filmTmdbId, previewDetail, showTmdbId } from "@/lib/tmdb";
import { useApi } from "@/lib/use-api";
import { filmDay, useItemDraft } from "@/lib/use-item-draft";

/**
 * A title's own page. A film is one sitting: where it stands, what you made of it, what
 * you filed it under. A show is all of that plus the one question a film never asks — how
 * far in are you — so it is the same page with one section wedged in where it belongs.
 *
 * They were two files for a while, and being 92% the same they drifted: one skeleton grew
 * a hard-coded pixel height the other had already replaced with a scale unit.
 *
 * `preview` is the same page for a title you have not archived — a recc you clicked. The
 * URL then carries TMDB's id rather than an item id, and there is no row to read, so the
 * archive call is skipped and TMDB's own payload stands in for it. Everything that would
 * write is gone; in its place is the offer to file the thing.
 */
export default function TitlePage({
  kind,
  preview = false,
}: {
  kind: ItemType;
  preview?: boolean;
}) {
  const { id } = useParams();
  // In preview the URL parameter is TMDB's id, not ours, and no archive row is fetched.
  const itemId = preview ? 0 : Number(id);
  // A friend's title, when the address says so. The page then reads and never writes:
  // the same page, with everything that would change the row taken off it.
  const [params] = useSearchParams();
  const user = params.get("user") ?? undefined;
  const readOnly = !!user;
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [filing, setFiling] = useState(false);

  const isShow = kind === "show";

  const {
    detail: row,
    draft,
    loading: rowLoading,
    error,
    busy,
    dirty,
    edit,
    reset,
    run,
    reload,
    save,
    remove,
  } = useItemDraft(itemId, user);

  // The archive answers first and TMDB fills in behind it, so the page never waits on the
  // slower of the two. No key (a manual entry) means no second call at all.
  const tmdbId = preview
    ? (id ?? null)
    : isShow
      ? showTmdbId(row?.tmdbKey)
      : filmTmdbId(row?.tmdbKey);
  const { data: tmdb, loading: tmdbLoading } = useApi(
    (signal) =>
      !tmdbId
        ? Promise.resolve(null)
        : isShow
          ? api.tmdb.show(tmdbId, signal)
          : api.tmdb.film(tmdbId, signal),
    [tmdbId, isShow],
  );

  // In preview there is nothing to read the page off but TMDB, so the page waits on it.
  const detail = preview ? (tmdb && tmdbId ? previewDetail(kind, tmdbId, tmdb) : null) : row;
  const loading = preview ? tmdbLoading : rowLoading;

  // The URL only knows a number; the server knows which kind it is. The server wins.
  if (!preview && detail && detail.type !== kind) {
    return <Navigate to={titlePath(detail.type, itemId, user)} replace />;
  }

  /** Imported rows carry a tmdbKey and nothing else; this fills the rest in. */
  const refresh = () => {
    if (detail?.tmdbKey) run(() => api.meta.refresh(detail.tmdbKey!), reload);
  };

  return (
    <section className="mx-auto max-w-6xl">
      <title>
        {detail ? `${detail.title} | Reelm.` : isShow ? "Show | Reelm." : "Film | Reelm."}
      </title>

      {!detail || (!draft && !preview) ? (
        loading ? (
          <PageSkeleton sections={isShow ? 4 : 3} />
        ) : (
          <StateShell
            art={
              <Badge
                icon={<LuTriangleAlert size={20} strokeWidth={1.8} className="text-danger" />}
              />
            }
            title="Couldn't load this title"
            hint={
              error ??
              (preview
                ? "TMDB may be down, or may not have a title with that id."
                : readOnly
                  ? "It may have been removed, or that archive may no longer be open to you."
                  : "It may have been removed from your archive.")
            }
          >
            <Button variant="secondary" onClick={preview ? () => location.reload() : reload}>
              <LuRotateCw size={14} aria-hidden="true" />
              Try again
            </Button>
          </StateShell>
        )
      ) : (
        <article className="animate-[rise_260ms_var(--ease-out)_backwards]">
          <TitleHero
            detail={detail}
            tmdb={tmdb}
            loading={tmdbLoading}
            busy={busy}
            onRefresh={refresh}
            onEdit={() => setEditing(true)}
            onAddToList={detail.tmdbKey && !preview ? () => setFiling(true) : undefined}
            onRemove={() => setConfirming(true)}
            readOnly={readOnly || preview}
          />

          {/* Whose page you are standing on, and the way back to the rest of it. */}
          {user && (
            <p className="mt-5 font-mono text-[11.5px] text-ink-3">
              from{" "}
              <Link
                to={archivePath(user)}
                className="text-ink underline decoration-line decoration-1 underline-offset-4 transition-colors duration-150 ease-out hover:decoration-accent"
              >
                @{user}'s archive
              </Link>
            </p>
          )}

          <div className="mt-10 grid gap-x-10 gap-y-10 lg:grid-cols-[minmax(0,1fr)_320px] max-sm:mt-8">
            {/* The main column reads in the order you'd tell someone about the title: what
                it's about, what you made of it, then who made it. Yours sits second
                because it answers the synopsis, and how far in you are is part of your
                take, so it follows directly rather than sitting down with the credits. */}
            <div className="flex min-w-0 flex-col gap-10 max-sm:gap-8">
              <Synopsis detail={detail} tmdb={tmdb} loading={tmdbLoading} />

              {/* No draft means no row to edit, which the gate above only lets through in
                  preview — so this is `preview`, said in the form the compiler can check. */}
              {!draft ? (
                <NotYours tmdbKey={detail.tmdbKey!} type={kind} />
              ) : (
                <MyTake
                  title={detail.title}
                  posterPath={detail.meta?.posterPath ?? null}
                  draft={draft}
                  saved={{
                    status: detail.status,
                    liked: detail.liked,
                    score: detail.score,
                    tags: detail.tags,
                    note: detail.note ?? "",
                    watchedOn: filmDay(detail),
                  }}
                  kind={kind}
                  statuses={STATUSES_FOR(kind)}
                  heading={user ? `@${user}'s take` : "My take"}
                  readOnly={readOnly}
                  busy={busy}
                  dirty={dirty}
                  error={error}
                  editing={editing}
                  onEditing={setEditing}
                  edit={edit}
                  reset={reset}
                  onSave={() => save()}
                />
              )}

              {/* Seasons commit on the toggle rather than on Save — the server re-derives
                  the item's status from them, which is why this reloads after. */}
              {isShow && !preview && (
                <Seasons
                  detail={detail}
                  busy={busy}
                  run={run}
                  onWritten={reload}
                  readOnly={readOnly}
                />
              )}

              <Cast tmdb={tmdb} loading={tmdbLoading} />
              <Crew tmdb={tmdb} loading={tmdbLoading} />
            </div>

            {/* The spec sheet keeps to the rail and follows you down the page — reference
                you glance at, not prose you read. It carries its own header, so it starts
                level with the first section beside it. */}
            <aside className="flex flex-col gap-10 max-sm:gap-8 lg:sticky lg:top-22 lg:order-last lg:self-start">
              {/* Above the spec sheet: where it is streaming is the one thing in the rail
                  you might act on tonight. */}
              <WhereToWatch tmdb={tmdb} loading={tmdbLoading} />
              <Details detail={detail} tmdb={tmdb} loading={tmdbLoading} />
            </aside>
          </div>

          {/* A list holds tmdbKeys, so only a title TMDB knows can go in one. */}
          {detail.tmdbKey && !preview && (
            <AddToListDialog
              open={filing}
              tmdbKey={detail.tmdbKey}
              title={detail.title}
              onClose={() => setFiling(false)}
            />
          )}

          {/* Removing a title is not part of editing your take, so it does not live in that
              dialog — it is a page-level action with a page-level confirmation. */}
          <ConfirmDialog
            open={confirming && !readOnly && !preview}
            busy={busy}
            title={`Remove ${detail.title}?`}
            body="It leaves your archive for good, along with your status, score and tags."
            confirmLabel="Remove"
            onCancel={() => setConfirming(false)}
            onConfirm={() => remove(() => navigate("/archive"))}
          />
        </article>
      )}
    </section>
  );
}
