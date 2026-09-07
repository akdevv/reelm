import { useRef, useState, type ReactNode } from "react";
import { LuDownload, LuLogOut, LuUpload } from "react-icons/lu";
import { SiGithub } from "react-icons/si";

import ImportDialog from "@/components/archive/toolbar/import-dialog";
import Connections from "@/components/profile/connections";
import { Button } from "@/components/ui/button";
import Section from "@/components/ui/section";
import Skeleton from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useSession } from "@/lib/use-session";

/**
 * Your account, in three short lists.
 *
 * Ordered by consequence: which apps hold a key is the only thing here that can surprise
 * you later, so it leads; the handle and the sign-in method are facts you look up once a
 * year, so they close.
 *
 * Almost every explanation is gone. A settings page earns its calm by saying the fact and
 * stopping — the two sentences left are the two that change what you would click.
 */
export default function Settings() {
  const { user, signOut } = useSession();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  return (
    <section className="mx-auto max-w-xl">
      <title>Settings | Reelm.</title>
      <meta
        name="description"
        content="Your account, your data, and the apps holding a key to your archive."
      />

      {/* No avatar block above this: the navbar already carries your face, and the handle
          is a row further down. Saying it three times is not presence, it is repetition. */}
      <h1 className="font-display text-[44px] leading-none text-ink max-sm:text-[32px]">
        Settings<span className="text-accent-text">.</span>
      </h1>

      <div className="mt-10 max-sm:mt-8">
        <Connections />
      </div>

      <div className="mt-12 max-sm:mt-10">
        <Section title="Your data">
          <dl className="mt-4 border-t border-line-soft">
            <Row label="Export">
              <span className="flex items-center gap-2">
                {(["json", "csv"] as const).map((format) => (
                  <Button key={format} asChild variant="outline" size="sm">
                    <a href={api.data.exportUrl(format)} download>
                      <LuDownload size={13} aria-hidden="true" />
                      {format.toUpperCase()}
                    </a>
                  </Button>
                ))}
              </span>
            </Row>

            <Row label="Import">
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <LuUpload size={13} aria-hidden="true" />
                Choose a file
              </Button>
            </Row>
          </dl>

          <p className="mt-3 text-[12.5px] text-ink-3">
            Titles you already have are updated, never added twice.
          </p>

          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            className="hidden"
            onChange={(event) => {
              const chosen = event.target.files?.[0];
              event.target.value = "";
              if (chosen) setFile(chosen);
            }}
          />
        </Section>
      </div>

      <div className="mt-12 max-sm:mt-10">
        <Section title="Account">
          <dl className="mt-4 border-t border-line-soft">
            <Row label="Handle">
              {user ? (
                <span className="font-mono text-[12.5px] text-ink">@{user.handle}</span>
              ) : (
                <Skeleton className="h-3.5 w-20" />
              )}
            </Row>

            <Row label="Sign-in">
              <span className="flex items-center gap-2 text-[13px] text-ink-2">
                <SiGithub size={13} aria-hidden="true" className="text-ink-3" />
                GitHub
              </span>
            </Row>

            {/* In the list rather than floating under it. Set apart, a lone ghost button
                in the corner read as something left over, and it is the same shape of
                thing as the two rows above: a fact about this account with one control. */}
            <Row label="Session">
              <Button variant="outline" size="sm" onClick={() => void signOut()}>
                <LuLogOut size={13} aria-hidden="true" />
                Log out
              </Button>
            </Row>
          </dl>
        </Section>
      </div>

      <ImportDialog file={file} onClose={() => setFile(null)} onImported={() => {}} />
    </section>
  );
}

/** A fact on the left, the thing you can do about it on the right. The only row this page has. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-6 border-b border-line-soft py-2.5">
      <dt className="text-[13.5px] text-ink-2">{label}</dt>
      <dd className="flex min-w-0 flex-none justify-end">{children}</dd>
    </div>
  );
}
