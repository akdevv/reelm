#!/usr/bin/env node
/**
 * Three people with archives, and a live session for each — so the friends feature can be
 * exercised without a second GitHub account.
 *
 * Local D1 only. It writes a session whose token is printed in plain text, which is exactly
 * the thing that must never exist against a real database, so --remote is refused outright.
 *
 * Two phases, because the second one is not this script's to reimplement: the users and
 * their sessions go straight into D1, then the titles are added through the running API as
 * those users, so TMDB ingest, status derivation and every validation rule are the ones the
 * app actually uses.
 *
 *   pnpm --filter @reelm/api dev                          # in another terminal
 *   pnpm --filter @reelm/api seed:people -- --me akdevv
 *
 * `--me <handle>` also wires them to your own account: two accepted, one still asking.
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

const API = process.env.REELM_API ?? "http://localhost:8787";
const DB = "reelm";

/** The table stores the hash; the cookie carries the token. Same as `key()` in session.ts. */
const sessionKey = (token) => createHash("sha256").update(token).digest("hex");

const PEOPLE = [
  {
    handle: "ada",
    name: "Ada Lovelace",
    avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
    items: [
      { tmdbKey: "movie:550", status: "watched", score: 9, liked: true, tags: ["late night"] },
      { tmdbKey: "movie:27205", status: "watched", score: 8, liked: true },
      { tmdbKey: "movie:238", status: "watched", score: 10, liked: true, tags: ["rewatch"] },
      { tmdbKey: "movie:496243", status: "watched", score: 9, liked: true },
      { tmdbKey: "tv:1396", status: "watching" },
      { tmdbKey: "movie:129", status: "watchlist" },
    ],
  },
  {
    handle: "grace",
    name: "Grace Hopper",
    avatarUrl: null,
    items: [
      { tmdbKey: "movie:680", status: "watched", score: 10, liked: true },
      { tmdbKey: "movie:155", status: "watched", score: 7 },
      { tmdbKey: "movie:389", status: "watched", score: 8, liked: true, tags: ["one room"] },
      { tmdbKey: "tv:1399", status: "watching" },
      { tmdbKey: "movie:13", status: "dropped", liked: false },
    ],
  },
  {
    handle: "linus",
    name: "Linus Torvalds",
    avatarUrl: null,
    items: [
      { tmdbKey: "movie:1891", status: "watched", score: 9, liked: true },
      { tmdbKey: "movie:122", status: "watched", score: 9, liked: true },
      { tmdbKey: "tv:60625", status: "watching" },
      { tmdbKey: "movie:157336", status: "watchlist" },
    ],
  },
];

/** `dev-ada`, and so on. Predictable on purpose: you have to be able to type it into DevTools. */
const tokenFor = (handle) => `dev-${handle}`;

/**
 * What the seeded people are to `--me <handle>`, so a real account lands on a friends page
 * with something on it: two archives already open, and one request still asking.
 */
const RELATIONS = [
  { handle: "ada", status: "accepted", requester: "ada" },
  { handle: "grace", status: "accepted", requester: "me" },
  { handle: "linus", status: "pending", requester: "linus" },
];

const sql = (statement) =>
  execFileSync("npx", ["wrangler", "d1", "execute", DB, "--local", "--command", statement], {
    cwd: new URL("..", import.meta.url).pathname,
    stdio: ["ignore", "pipe", "pipe"],
  }).toString();

/** wrangler prints a JSON envelope; the rows are one level down. */
const read = (statement) => {
  const out = execFileSync(
    "npx",
    ["wrangler", "d1", "execute", DB, "--local", "--command", statement, "--json"],
    { cwd: new URL("..", import.meta.url).pathname, stdio: ["ignore", "pipe", "pipe"] },
  ).toString();
  return JSON.parse(out.slice(out.indexOf("[")))[0]?.results ?? [];
};

const q = (value) =>
  value === null || value === undefined ? "null" : `'${String(value).replace(/'/g, "''")}'`;

async function main() {
  if (process.argv.includes("--remote")) {
    console.error("refused: this writes a known session token. Local D1 only.");
    process.exit(1);
  }

  // One statement per person, so re-running is a no-op on the row and a refresh on the session.
  for (const { handle, name, avatarUrl } of PEOPLE) {
    sql(
      `insert or ignore into user (github_id, handle, name, avatar_url) values ` +
        `('dev-${handle}', ${q(handle)}, ${q(name)}, ${q(avatarUrl)});`,
    );
    sql(
      `insert or replace into session (id, user_id, expires_at) ` +
        `select '${sessionKey(tokenFor(handle))}', id, '2099-01-01T00:00:00.000Z' ` +
        `from user where handle = ${q(handle)};`,
    );
  }
  console.log(`seeded ${PEOPLE.length} people into local D1`);

  // Friendships are rows, not requests, so this half needs no API — and `min`/`max` put the
  // pair in the order the table's CHECK insists on.
  const meIndex = process.argv.indexOf("--me");
  const me = meIndex === -1 ? null : process.argv[meIndex + 1];
  if (me) {
    const [{ id } = {}] = read(`select id from user where handle = ${q(me)};`);
    if (!id) {
      console.error(`no local account with handle @${me} — sign in once, then re-run.`);
      process.exit(1);
    }

    for (const { handle, status, requester } of RELATIONS) {
      const requestedBy = requester === "me" ? "me.id" : "them.id";
      const respondedAt = status === "pending" ? "null" : `'${new Date().toISOString()}'`;
      sql(
        `insert or replace into friendship (user_a, user_b, status, requested_by, responded_at) ` +
          `select min(me.id, them.id), max(me.id, them.id), '${status}', ${requestedBy}, ${respondedAt} ` +
          `from user me, user them where me.handle = ${q(me)} and them.handle = ${q(handle)};`,
      );
      console.log(
        `  @${me} ↔ @${handle}: ${status}${status === "pending" ? ` (from @${handle})` : ""}`,
      );
    }
  }
  console.log("");

  // Everything below needs the API up: adding a title is what pulls it from TMDB.
  const reachable = await fetch(`${API}/health`).then(
    (r) => r.ok,
    () => false,
  );
  if (!reachable) {
    console.error(`no API at ${API} — start it with \`pnpm --filter @reelm/api dev\` and re-run.`);
    console.error("(the people exist; only their archives are missing)");
    process.exit(1);
  }

  for (const person of PEOPLE) {
    const cookie = `sid=${tokenFor(person.handle)}`;
    let added = 0;

    for (const item of person.items) {
      const res = await fetch(`${API}/api/items`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify(item),
      });
      if (res.ok) added++;
      else
        console.error(`  ${person.handle}: ${item.tmdbKey} -> ${res.status} ${await res.text()}`);
    }

    console.log(`@${person.handle}: ${added}/${person.items.length} titles`);
  }

  console.log("\nsign in as one of them by setting this cookie on the site:\n");
  for (const { handle } of PEOPLE) console.log(`  sid=${tokenFor(handle)}    @${handle}`);
  console.log("\nDevTools > Application > Cookies > http://localhost:5173 > add sid.");
  console.log("Use a second browser profile so your own session stays signed in.");
}

await main();
