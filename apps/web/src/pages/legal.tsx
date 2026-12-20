import type { ReactNode } from "react";
import { Link } from "react-router";

const UPDATED = "19 December 2026";
const CONTACT = "hello@reelm.akdevv.com";

/** Short sections in plain words. */
function Page({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <article className="mx-auto max-w-2xl pb-8">
      <title>{`${title} · Reelm`}</title>
      <meta name="description" content={description} />

      <h1 className="font-display text-[56px] leading-none text-ink max-sm:text-[40px]">
        {title}
        <span className="text-accent-text">.</span>
      </h1>
      <p className="mt-4 text-[13px] text-ink-3">Last updated {UPDATED}</p>

      <div className="mt-12 flex flex-col gap-10 text-[15px] leading-relaxed text-ink-2 max-sm:mt-9">
        {children}
      </div>

      <p className="mt-14 border-t border-line-soft pt-6 text-[13.5px] text-ink-3">
        Questions, or something to report? Write to{" "}
        <a
          href={`mailto:${CONTACT}`}
          className="text-ink-2 underline decoration-line underline-offset-4 hover:text-ink"
        >
          {CONTACT}
        </a>
        .
      </p>
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </section>
  );
}

export function Privacy() {
  return (
    <Page title="Privacy" description="How Reelm handles your data.">
      <p>
        Reelm is a personal archive. It keeps what you put into it so it can show it back to you and
        to the friends you choose. There are no ads and no trackers, and nothing is sold or shared
        for marketing.
      </p>

      <Part title="What Reelm keeps">
        <ul>
          <li>
            Your email address and name, and a link to your Google profile photo if you sign in with
            Google.
          </li>
          <li>Your password, stored only as a salted hash. Nobody can read it back.</li>
          <li>
            Your archive: the titles you add, statuses, scores, verdicts, tags, notes, watch dates,
            episode progress, lists and friendships.
          </li>
          <li>
            For each signed-in session, when it started and the IP address and browser it started
            from, to keep your account secure.
          </li>
          <li>
            A file you import is read into your archive and then deleted. If an import stops
            partway, the file is kept until you retry it or start another.
          </li>
          <li>
            When a page breaks, the error, your browser and your account ID are logged so it can be
            fixed.
          </li>
        </ul>
      </Part>

      <Part title="Cookies and your browser">
        <ul>
          <li>A cookie that keeps you signed in, for up to 30 days.</li>
          <li>
            A cookie that remembers whether you last signed in with Google or email, so the sign-in
            page can point you back to it. It stays after you sign out, for up to 30 days.
          </li>
          <li>During Google sign-in, a short-lived cookie that keeps the hand-off secure.</li>
          <li>Your theme and archive layout, kept in your browser's local storage.</li>
        </ul>
        <p>None of these track you, and there are no cookies from anyone else.</p>
      </Part>

      <Part title="Who else sees it">
        <ul>
          <li>
            Anyone signed in can see your name, handle, photo, when you joined and how many titles
            you have, so they can find you.
          </li>
          <li>
            Friends you accept can see your archive, scores, history and stats. Your notes stay
            yours. Each list shows only to the people its own setting allows.
          </li>
          <li>
            Apps you connect through the MCP server can read and change your archive until you
            disconnect them in Settings.
          </li>
        </ul>
      </Part>

      <Part title="Services Reelm relies on">
        <ul>
          <li>
            Cloudflare hosts Reelm and its database. It keeps short-lived request logs, including IP
            addresses, to run and protect the service, and counts visits with Cloudflare Web
            Analytics, which uses no cookies and doesn't follow you across sites. Your IP address is
            also used briefly to limit sign-in attempts.
          </li>
          <li>
            Resend delivers Reelm's emails: confirming your address and resetting your password. It
            receives your email address and the message.
          </li>
          <li>Google, only if you choose to sign in with it.</li>
          <li>
            TMDB supplies titles and posters. Your browser loads poster images from their servers,
            and Google profile photos from Google's.
          </li>
        </ul>
      </Part>

      <Part title="Taking it back">
        <p>
          Export everything as JSON or CSV from Settings whenever you like. Delete your account from
          Settings and your archive, lists, friendships, sessions and connected apps are removed at
          once. Cloudflare's database recovery history can hold a copy for up to 30 days after that,
          and then it is gone.
        </p>
      </Part>

      <Part title="Changes">
        <p>If this policy changes in a way that matters, the date above changes with it.</p>
      </Part>
    </Page>
  );
}

export function Terms() {
  return (
    <Page title="Terms" description="The terms for using Reelm.">
      <p>
        Reelm is free and run by one person. Using it means agreeing to the following. The{" "}
        <Link to="/privacy" className="text-ink underline decoration-line underline-offset-4">
          privacy policy
        </Link>{" "}
        covers what happens to your data.
      </p>

      <Part title="Who can use it">
        <p>You need to be 13 or older to make an account.</p>
      </Part>

      <Part title="Your archive is yours">
        <p>
          What you put in stays yours. You can export it or delete it at any time, and Reelm claims
          no rights over it beyond storing it and showing it to you and the people you choose.
        </p>
      </Part>

      <Part title="Use it fairly">
        <ul>
          <li>One account per person, and keep your password to yourself.</li>
          <li>Don't scrape, overload or try to break the service or other people's accounts.</li>
          <li>Don't use names, notes or lists to harass anyone.</li>
        </ul>
        <p>Accounts that do any of this may be suspended or removed.</p>
      </Part>

      <Part title="No guarantees">
        <p>
          Reelm is provided as it is, without warranty of any kind. It may be down, lose data or
          change, and it may one day shut down. If it does, you will get notice and time to export
          where possible. Keep your own export if the archive matters to you.
        </p>
      </Part>

      <Part title="Film and TV data">
        <p>
          Titles, posters and streaming details come from TMDB and JustWatch. This product uses the
          TMDB API but is not endorsed or certified by TMDB.
        </p>
      </Part>

      <Part title="Changes">
        <p>If these terms change in a way that matters, the date above changes with it.</p>
      </Part>
    </Page>
  );
}
