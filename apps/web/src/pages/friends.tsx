import { useState } from "react";
import type { PublicUser } from "@reelm/shared";
import { Link } from "react-router";
import { LuInbox, LuSend, LuUserRoundSearch, LuUsers } from "react-icons/lu";

import Search from "@/components/archive/toolbar/search";
import CentralPerk from "@/components/common/illustrations/central-perk";
import PageTitle from "@/components/common/page-title";
import StateShell from "@/components/common/state-shell";
import FriendButton from "@/components/friends/friend-button";
import PersonRow from "@/components/friends/person-row";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/**
 * Friends and pending requests. Requests waiting on you come first, then sent, then
 * friends.
 */
export default function Friends() {
  const [query, setQuery] = useState("");
  const [stamp, setStamp] = useState(0);

  const lists = useApi((signal) => api.friends.list(signal), [stamp]);
  const found = useApi(
    (signal) => (query ? api.users.search(query, signal) : Promise.resolve([])),
    [query, stamp],
  );

  // Answering a request changes two lists, so all three reload.
  const refresh = () => setStamp((n) => n + 1);

  const { friends = [], incoming = [], outgoing = [] } = lists.data ?? {};
  const nobody =
    !lists.loading && lists.data && !friends.length && !incoming.length && !outgoing.length;

  return (
    <section className="mx-auto max-w-2xl">
      <title>Friends · Reelm</title>
      <meta name="description" content="Your friends and friend requests." />

      <PageTitle>Friends</PageTitle>

      <div className="flex items-center gap-3">
        <Search onChange={setQuery} placeholder="Find someone by handle…" />
      </div>

      {query ? (
        <div className="mt-8">
          <Section
            title={`Handles matching “${query}”`}
            icon={<LuUserRoundSearch size={14} strokeWidth={2} />}
          >
            {found.loading && !found.data ? (
              <RowSkeletons />
            ) : found.data?.length ? (
              <ul className="border-t border-line-soft">
                {found.data.map((person) => (
                  <PersonRow key={person.id} person={person}>
                    <FriendButton handle={person.handle} state={person.state} onChange={refresh} />
                  </PersonRow>
                ))}
              </ul>
            ) : (
              <p className="border-t border-line-soft py-6 text-[13.5px] text-ink-3">
                No handle or name contains “{query}”. A handle starts as the first part of their
                email address.
              </p>
            )}
          </Section>
        </div>
      ) : lists.error ? (
        <p role="alert" className="mt-8 text-center text-sm text-danger">
          {lists.error}
        </p>
      ) : nobody ? (
        <StateShell
          art={<CentralPerk />}
          title="The couch is yours"
          hint="Search for a friend by handle to send your first request."
        >
          <Button asChild variant="secondary">
            <Link to="/archive">Back to your archive</Link>
          </Button>
        </StateShell>
      ) : (
        <div className="mt-9 flex flex-col gap-9">
          <People
            title="Waiting on you"
            icon={<LuInbox size={14} strokeWidth={2} />}
            people={incoming}
            state="incoming"
            loading={lists.loading}
            onChange={refresh}
          />
          <People
            title="Sent"
            icon={<LuSend size={13} strokeWidth={2} />}
            people={outgoing}
            state="outgoing"
            loading={lists.loading}
            onChange={refresh}
          />
          <People
            title="Friends"
            icon={<LuUsers size={14} strokeWidth={2} />}
            people={friends}
            state="friends"
            loading={lists.loading}
            onChange={refresh}
          />
        </div>
      )}

      {lists.error && <p className="mt-6 font-mono text-[11.5px] text-danger">{lists.error}</p>}
    </section>
  );
}

/** A missing list hides its whole section. */
function People({
  title,
  icon,
  people,
  state,
  loading,
  onChange,
}: {
  title: string;
  icon: React.ReactNode;
  people: PublicUser[];
  state: "incoming" | "outgoing" | "friends";
  loading: boolean;
  onChange: () => void;
}) {
  if (loading && !people.length) return <RowSkeletons />;
  if (!people.length) return null;

  return (
    <Section title={title} icon={icon} aside={<Count n={people.length} />}>
      <ul className="border-t border-line-soft">
        {people.map((person) => (
          <PersonRow key={person.id} person={person}>
            {/* The unfriend control shows on hover; always on phones. */}
            <span
              className={
                state === "friends"
                  ? "opacity-0 transition-opacity duration-150 ease-out focus-within:opacity-100 group-hover/row:opacity-100 max-sm:opacity-100 motion-reduce:transition-none"
                  : undefined
              }
            >
              <FriendButton handle={person.handle} state={state} onChange={onChange} />
            </span>
          </PersonRow>
        ))}
      </ul>
    </Section>
  );
}

const Count = ({ n }: { n: number }) => (
  <span className="rounded-full border border-line-soft bg-raised/50 px-2 py-0.5 font-mono text-[10.5px] leading-4 text-ink-3">
    {n}
  </span>
);

const RowSkeletons = () => (
  <div className="border-t border-line-soft">
    {Array.from({ length: 3 }, (_, i) => (
      <div key={i} className="flex items-center gap-3.5 border-b border-line-soft py-3">
        <Skeleton className="size-10 flex-none rounded-full" />
        <div className="min-w-0 flex-1">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="mt-2.5 h-2.5 w-24" />
        </div>
      </div>
    ))}
  </div>
);
