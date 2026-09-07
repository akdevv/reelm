import { Hono } from "hono";
import { setCookie } from "hono/cookie";

import { db } from "@/db";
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

/** Long enough to sign in with GitHub and read the page, short enough not to linger. */
const RETURN_MAX_AGE = 900;
export const RETURN_COOKIE = "mcp_return";

/** Inline rather than an icon font: two glyphs are not worth a network request. */
const TICK =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ff6a1f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const WARN =
  '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#757575" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>';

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
const page = (client: string, handle: string, state: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Connect ${escape(client)} to reelm</title>
<!-- Without this the browser asks for /favicon.ico, the SPA fallback answers with
     index.html, and the tab shows nothing. -->
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Instrument+Serif&display=swap" rel="stylesheet">
<style>
  /* The tokens from apps/web/src/index.css, copied rather than imported: this page is
     served by the Worker, before any bundle exists, and it is the only thing a friend
     sees before trusting a client with their archive. Keep the two in step by hand. */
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
  }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px;
    background: var(--canvas); color: var(--ink);
    font: 400 14px/1.55 "Geist", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  main {
    width: 100%; max-width: 400px; background: var(--surface);
    border: 1px solid var(--line-soft); border-radius: 14px; padding: 28px;
    box-shadow: 0 16px 32px rgba(0, 0, 0, 0.34);
  }
  .mark { display: block; height: 26px; width: auto; margin-bottom: 22px; }
  h1 {
    font-family: "Instrument Serif", Georgia, serif; font-weight: 400;
    font-size: 26px; line-height: 1.2; margin: 0 0 8px; letter-spacing: -0.01em;
  }
  h1 em { font-style: normal; color: var(--accent); }
  .who { color: var(--ink-2); margin: 0 0 22px; }
  .who b { color: var(--ink); font-weight: 500; }
  h2 {
    font-size: 11px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase;
    color: var(--ink-3); margin: 0 0 10px;
  }
  ul { list-style: none; margin: 0 0 26px; padding: 0; }
  li {
    display: flex; gap: 10px; align-items: flex-start;
    color: var(--ink-2); padding: 5px 0;
  }
  li svg { flex: none; margin-top: 3px; }
  li.warn { color: var(--ink-2); }
  form { display: flex; gap: 8px; }
  button {
    flex: 1; height: 40px; border-radius: 8px; cursor: pointer;
    font: 500 13px "Geist", system-ui, sans-serif;
    border: 1px solid var(--line); background: var(--raised); color: var(--ink);
    transition: filter 150ms cubic-bezier(0.23, 1, 0.32, 1), transform 150ms;
  }
  button.go { background: var(--accent); color: var(--accent-ink); border-color: var(--accent); }
  button:hover { filter: brightness(1.12); }
  button:active { transform: scale(0.98); }
  button:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  footer { margin-top: 18px; color: var(--ink-3); font-size: 11px; line-height: 1.5; }
</style>
</head>
<body>
<main>
  <img src="/favicon.svg" alt="reelm" class="mark">
  <h1>Connect <em>${escape(client)}</em></h1>
  <p class="who">Signed in as <b>${escape(handle)}</b>.</p>

  <h2>It will be able to</h2>
  <ul>
    <li>${TICK} Read your archive, lists, stats and recommendations</li>
    <li>${TICK} Add and update titles, and log what you watch</li>
    <li class="warn">${WARN} Delete titles, lists and watch history</li>
  </ul>

  <form method="post">
    <input type="hidden" name="state" value="${escape(state)}">
    <button name="decision" value="deny">Cancel</button>
    <button name="decision" value="allow" class="go">Allow</button>
  </form>

  <footer>You can disconnect this at any time from reelm.</footer>
</main>
</body>
</html>`;

/**
 * Where the client sends the browser. The request is parsed by the provider, parked in a
 * cookie, and picked back up after GitHub if there is nobody signed in yet.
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
    return c.redirect("/api/auth/github");
  }

  const request = await c.env.OAUTH_PROVIDER.parseAuthRequest(c.req.raw);
  const client = await c.env.OAUTH_PROVIDER.lookupClient(request.clientId);

  return c.html(
    page(client?.clientName || request.clientId, user.handle, btoa(JSON.stringify(request))),
  );
});

/** Allow or cancel. Nothing is written until somebody presses a button. */
app.post("/authorize", async (c) => {
  const user = c.get("user");
  if (!user) return c.redirect("/api/auth/github");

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
