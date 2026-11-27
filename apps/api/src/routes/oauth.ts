import { Hono } from "hono";
import { setCookie } from "hono/cookie";

import { db } from "@/db";
import { RETURN_COOKIE } from "@/lib/login";
import { issueSession, type App } from "@/lib/session";

/**
 * The half of OAuth a person actually sees.
 *
 * `workers-oauth-provider` owns the machinery — client registration, the token endpoint,
 * both discovery documents — and hands over exactly once, here, to ask the only question
 * it cannot answer on its own: is this you, and do you want to allow it.
 *
 * Everything else about the grant is deliberately thin. Approving mints an ordinary
 * session row and puts its token in the grant, because an authorised MCP client is a
 * long-lived session by another name. That means no second kind of credential to expire,
 * renew or revoke, and every tool call arrives at the API as the signed-in person it
 * belongs to rather than as something the MCP layer vouches for.
 */
const app = new Hono<App>();

/** Long enough to sign in and read the page, short enough not to linger. */
const RETURN_MAX_AGE = 900;

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch] as string,
  );

/**
 * The page. Deliberately plain HTML rather than part of the React app: it is rendered
 * once, mid-redirect, and pulling the whole bundle in to draw two buttons would put a
 * blank screen in the middle of somebody's first connection.
 */
/**
 * Lucide, hand-drawn here because this page ships no bundle. One stroke weight across
 * all three, so the list reads as a set rather than three borrowed glyphs.
 */
const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;

const EYE = icon(
  '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0Z"/><circle cx="12" cy="12" r="3"/>',
);
const PENCIL = icon('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>');
const TRASH = icon(
  '<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
);

/** An avatar or logo a stranger supplied. Anything but http(s) is simply not drawn. */
const safeSrc = (url: string | null | undefined) =>
  url && /^https:\/\//i.test(url) ? escape(url) : null;

/** Their initial, for a client that registered no logo. */
const monogram = (name: string) => escape(name.trim().charAt(0).toUpperCase() || "?");

const page = (opts: {
  client: string;
  clientLogo: string | null;
  handle: string;
  avatar: string | null;
  state: string;
}) => {
  const logo = safeSrc(opts.clientLogo);
  const avatar = safeSrc(opts.avatar);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect ${escape(opts.client)} to reelm</title>
<!-- Without this the browser asks for /favicon.ico, the SPA fallback answers with
     index.html, and the tab sits blank. -->
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&display=swap" rel="stylesheet">
<style>
  /* The tokens from apps/web/src/index.css, copied rather than imported: this page is
     served by the Worker, before any bundle exists. Keep the two in step by hand. */
  :root {
    color-scheme: dark;
    --canvas: #0b0b0b;
    --surface: #141414;
    --raised: #1d1d1d;
    --line: #313131;
    --line-soft: #202020;
    --ink: #f2f2f2;
    --ink-2: #a9a9a9;
    --ink-3: #757575;
    --accent: #ff6a1f;
    --accent-ink: #140702;
    --danger: #ff5347;
  }
  * { box-sizing: border-box; }
  ::selection { background: rgba(255, 106, 31, 0.28); color: var(--ink); }
  body {
    margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px;
    background: var(--canvas); color: var(--ink);
    font: 400 14px/1.6 "Geist", system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  main { width: 100%; max-width: 352px; }

  /* The two ends of the connection, with the account it is being granted for sitting
     on the join. The mark is doing work here rather than sitting in a corner. */
  .pair { display: flex; align-items: center; justify-content: center; gap: 0; margin-bottom: 30px; }
  .tile {
    width: 52px; height: 52px; border-radius: 13px; flex: none;
    display: grid; place-items: center; overflow: hidden;
    background: var(--surface); border: 1px solid var(--line-soft);
    font-size: 19px; font-weight: 500; color: var(--ink-2);
  }
  .tile { position: relative; }
  .tile img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .tile .over { position: absolute; inset: 0; }
  .tile.reelm { background: #0f0f0f; }
  .tile.reelm img { width: 32px; height: 32px; object-fit: contain; }
  .link {
    flex: 1; height: 1px; max-width: 46px;
    background: repeating-linear-gradient(90deg, var(--line) 0 3px, transparent 3px 7px);
  }

  h1 { font-size: 21px; font-weight: 400; letter-spacing: -0.015em; line-height: 1.3; margin: 0 0 8px; }
  .lede { color: var(--ink-2); margin: 0 0 22px; }

  /* Who is being connected. Named plainly, because this is the fact that decides
     whether the answer should be yes. */
  .who {
    display: flex; align-items: center; gap: 10px; margin: 0 0 24px;
    padding: 10px 12px; border: 1px solid var(--line-soft); border-radius: 10px;
    background: var(--surface);
  }
  .who img, .who .fallback {
    width: 30px; height: 30px; border-radius: 50%; flex: none; display: block;
    background: var(--raised);
  }
  .who .fallback { display: grid; place-items: center; font-size: 13px; color: var(--ink-3); }
  .who .name { font-weight: 500; letter-spacing: -0.01em; }
  .who .label { color: var(--ink-2); font-size: 12px; line-height: 1.3; }

  ul { list-style: none; margin: 0 0 26px; padding: 0; }
  li { display: flex; align-items: center; gap: 11px; color: var(--ink-2); padding: 7px 0; }
  li svg { width: 16px; height: 16px; flex: none; color: var(--ink-3); }
  li.risk { color: var(--ink-2); }
  li.risk svg { color: var(--danger); }

  form { display: flex; gap: 8px; }
  button {
    flex: 1; height: 40px; border-radius: 9px; cursor: pointer;
    font: 500 13px "Geist", system-ui, sans-serif;
    border: 1px solid var(--line); background: transparent; color: var(--ink-2);
    transition: filter 150ms cubic-bezier(0.23, 1, 0.32, 1), transform 150ms, color 150ms;
  }
  button:hover { color: var(--ink); }
  button.go { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
  button.go:hover { filter: brightness(1.12); }
  button:active { transform: scale(0.98); }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

  .fine { margin: 16px 0 0; text-align: center; color: var(--ink-2); font-size: 12px; }
</style>
</head>
<body>
<main>
  <div class="pair">
    <span class="tile reelm"><img src="/icon.svg" alt="reelm" width="32" height="32"></span>
    <span class="link" aria-hidden="true"></span>
    <span class="tile">${monogram(opts.client)}${
      logo
        ? `<img class="over" src="${logo}" alt="" width="52" height="52" referrerpolicy="no-referrer" onerror="this.remove()">`
        : ""
    }</span>
  </div>

  <h1>Connect ${escape(opts.client)} to reelm</h1>
  <p class="lede">It will act on your archive as you.</p>

  <div class="who">
    ${
      avatar
        ? `<img src="${avatar}" alt="" width="30" height="30" referrerpolicy="no-referrer" onerror="this.remove()">`
        : `<span class="fallback">${monogram(opts.handle)}</span>`
    }
    <span>
      <span class="label">Signed in as</span><br>
      <span class="name">${escape(opts.handle)}</span>
    </span>
  </div>

  <ul>
    <li>${EYE} Read your archive, lists and stats</li>
    <li>${PENCIL} Add titles and log what you watch</li>
    <li class="risk">${TRASH} Delete titles, lists and history</li>
  </ul>

  <form method="post">
    <input type="hidden" name="state" value="${escape(opts.state)}">
    <button name="decision" value="deny">Cancel</button>
    <button name="decision" value="allow" class="go">Allow</button>
  </form>

  <p class="fine">You can disconnect it later from reelm.</p>
</main>
</body>
</html>`;
};

/**
 * Where the client sends the browser. The request is parsed by the provider, parked in a
 * cookie, and picked back up after signing in if there is nobody signed in yet.
 */
app.get("/authorize", async (c) => {
  const user = c.get("user");
  if (!user) {
    // Park the address itself, not the parsed request: signing in comes back here and
    // this route runs again from the top, which is one fewer thing to keep in step.
    const here = new URL(c.req.url);
    setCookie(c, RETURN_COOKIE, here.pathname + here.search, {
      httpOnly: true,
      secure: here.protocol === "https:",
      sameSite: "Lax",
      path: "/",
      maxAge: RETURN_MAX_AGE,
    });
    // The login page, not a provider: there is more than one way in now, and picking
    // one is the person's call. Every one of them reads the parked address on the way out.
    return c.redirect("/login");
  }

  const request = await c.env.OAUTH_PROVIDER.parseAuthRequest(c.req.raw);
  const client = await c.env.OAUTH_PROVIDER.lookupClient(request.clientId);

  return c.html(
    page({
      client: client?.clientName?.trim() || "an app",
      clientLogo: client?.logoUri ?? null,
      handle: user.handle,
      avatar: user.avatarUrl,
      state: btoa(JSON.stringify(request)),
    }),
  );
});

/** Allow or cancel. Nothing is written until somebody presses a button. */
app.post("/authorize", async (c) => {
  const user = c.get("user");
  if (!user) return c.redirect("/login");

  const form = await c.req.formData();
  const state = String(form.get("state") ?? "");
  if (!state) return c.text("missing state", 400);

  let request;
  try {
    request = JSON.parse(atob(state));
  } catch {
    return c.text("bad state", 400);
  }

  if (form.get("decision") !== "allow") {
    const url = new URL(request.redirectUri as string);
    url.searchParams.set("error", "access_denied");
    if (request.state) url.searchParams.set("state", request.state as string);
    return c.redirect(url.toString());
  }

  // The session the client will act through. Ordinary in every way — it renews itself
  // while the client keeps using it, and dies with the account.
  const session = await issueSession(db(c.env.DB), user.id);

  const { redirectTo } = await c.env.OAUTH_PROVIDER.completeAuthorization({
    request,
    userId: String(user.id),
    metadata: { handle: user.handle },
    scope: request.scope ?? [],
    // Read back on every tool call. The session token never reaches the client.
    props: { userId: user.id, handle: user.handle, sid: session.id },
  });

  return c.redirect(redirectTo);
});

export default app;
