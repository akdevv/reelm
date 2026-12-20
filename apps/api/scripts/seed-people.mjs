#!/usr/bin/env node
/**
 * Adds three people with archives, a password and a session each, for testing friends locally.
 * Local D1 only: it writes a known password, so --remote is refused.
 * Users go straight into D1; titles are added through the running API so the real rules apply.
 *
 *   pnpm --filter @reelm/api dev                          # in another terminal
 *   pnpm --filter @reelm/api seed:people -- --me <handle>
 *
 * `--me <handle>` also links them to your account: two friends, one pending request.
 */
import { pbkdf2Sync, randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";

const API = process.env.REELM_API ?? "http://localhost:8787";
const DB = "reelm";

/** Same format as hashPassword() in src/lib/password.ts. */
const PASSWORD = "reelm-dev-password";
function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = pbkdf2Sync(password, salt, 100_000, 32, "sha256");
  return `pbkdf2-sha256$100000$${salt.toString("base64")}$${hash.toString("base64")}`;
}
const emailFor = (handle) => `${handle}@reelm.dev`;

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

/** Predictable on purpose, so you can paste it into DevTools. */
const tokenFor = (handle) => `dev-${handle}`;

/** How each person relates to `--me`. */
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

/** wrangler wraps rows in a JSON envelope. */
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

  // Safe to re-run: refreshes the password and session.
  const now = Date.now();
  const forever = Date.parse("2099-01-01");
  for (const { handle, name, avatarUrl } of PEOPLE) {
    const id = `dev-${handle}`;
    sql(
      `insert or ignore into user (id, name, email, email_verified, image, handle, created_at, updated_at) ` +
        `values (${q(id)}, ${q(name)}, ${q(emailFor(handle))}, 1, ${q(avatarUrl)}, ${q(handle)}, ${now}, ${now});`,
    );
    sql(
      `insert or replace into account (id, account_id, provider_id, user_id, password, created_at, updated_at) ` +
        `values ('dev-credential-${handle}', ${q(id)}, 'credential', ${q(id)}, ` +
        `${q(hashPassword(PASSWORD))}, ${now}, ${now});`,
    );
    sql(
      `insert or replace into session (id, token, user_id, expires_at, created_at, updated_at) ` +
        `values ('dev-session-${handle}', ${q(tokenFor(handle))}, ${q(id)}, ${forever}, ${now}, ${now});`,
    );
  }
  console.log(`seeded ${PEOPLE.length} people into local D1`);

  // Friendships go straight into D1; min/max give the order the table requires.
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

  // The rest needs the API running, to fetch titles from TMDB.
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
    const authorization = `Bearer ${tokenFor(person.handle)}`;
    let added = 0;

    for (const item of person.items) {
      const res = await fetch(`${API}/api/items`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization },
        body: JSON.stringify(item),
      });
      if (res.ok) added++;
      else
        console.error(`  ${person.handle}: ${item.tmdbKey} -> ${res.status} ${await res.text()}`);
    }

    console.log(`@${person.handle}: ${added}/${person.items.length} titles`);
  }

  console.log(`\nsign in as one of them on /login, password "${PASSWORD}":\n`);
  for (const { handle } of PEOPLE) console.log(`  ${emailFor(handle)}    @${handle}`);
  console.log("\nUse a second browser profile so your own session stays signed in.");
}

await main();
