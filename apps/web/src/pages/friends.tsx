import { useState } from "react";
import type { PublicUser } from "@reelm/shared";
import { Link } from "react-router";
import { LuInbox, LuSend, LuUserRoundSearch, LuUsers } from "react-icons/lu";

import { Search } from "@/components/archive";
import StateShell, { Badge } from "@/components/common/state-shell";
import FriendButton from "@/components/friends/friend-button";
import PersonRow from "@/components/friends/person-row";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useApi } from "@/lib/use-api";

/**
 * Everyone you are connected to, and everyone you are halfway to.
 *
 * Waiting on you comes first: it is the only list on the page that is asking you a
 * question. Sent sits under it because it is the same fact from the other side, and the
 * friends themselves come last — a list you read, not one you act on.
 */
export default function Friends() {
  const [query, setQuery] = useState("");
  const [stamp, setStamp] = useState(0);

  const lists = useApi((signal) => api.friends.list(signal), [stamp]);
  const found = useApi(
    (signal) => (query ? api.users.search(query, signal) : Promise.resolve([])),
    [query, stamp],
  );

  // Any answered request reorders two of the three lists, so they all come back at once.
  const refresh = () => setStamp((n) => n + 1);

  const { friends = [], incoming = [], outgoing = [] } = lists.data ?? {};
  const nobody = !lists.loading && !friends.length && !incoming.length && !outgoing.length;

  return (
    <section className="mx-auto max-w-2xl">
      <title>Friends | Reelm.</title>
      <meta
        name="description"
        content="The people whose archives are open to you, and the requests waiting on an answer."
      />

      {/* The count lives on each section heading, where it says which of the three lists
          it belongs to. Repeating the total up here said the same thing twice. */}
      <header>
        <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
          Friends<span className="text-accent-text">.</span>
        </h1>
      </header>

      {/* Finding somebody is the reason you came here with nobody on the page yet, so the
          field is above the lists rather than filed under them. */}
      <div className="mt-7 flex items-center gap-3">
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
                No handle contains “{query}”. A handle comes from GitHub, so it is usually the name
                they push code under.
              </p>
            )}
          </Section>
        </div>
      ) : nobody ? (
        <StateShell
          art={<Badge icon={<LuUsers size={20} strokeWidth={1.8} />} />}
          title="Nobody yet"
          hint="Search a handle to send the first request. Until somebody accepts, every archive here is only yours."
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

/** A list that isn't there is not a list with nothing in it — the whole block goes. */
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
            {/* An answered friendship needs no badge on the page called Friends — the
                control is how you end one, so it waits until you reach for it. A phone
                has no hover, so there it stays put. */}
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
