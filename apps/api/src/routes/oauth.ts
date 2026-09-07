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
<title>Connect to reelm</title>
<style>
  :root { color-scheme: dark; }
  body {
    margin: 0; min-height: 100dvh; display: grid; place-items: center;
    background: #0c0c0d; color: #ededee; padding: 24px;
    font: 14px/1.5 ui-sans-serif, -apple-system, system-ui, sans-serif;
  }
  main { width: 100%; max-width: 380px; }
  h1 { font-size: 17px; font-weight: 500; letter-spacing: -0.01em; margin: 0 0 6px; }
  p { color: #a1a1a5; margin: 0 0 20px; }
  strong { color: #ededee; font-weight: 500; }
  ul { color: #a1a1a5; margin: 0 0 24px; padding-left: 18px; }
  li { margin: 3px 0; }
  form { display: flex; gap: 8px; }
  button {
    flex: 1; height: 38px; border-radius: 8px; border: 1px solid #2a2a2d;
    background: #17171a; color: #ededee; font: inherit; cursor: pointer;
  }
  button.go { background: #ededee; color: #0c0c0d; border-color: #ededee; font-weight: 500; }
  button:hover { filter: brightness(1.15); }
</style>
</head>
<body>
<main>
  <h1>Connect ${escape(client)} to reelm</h1>
  <p>Signed in as <strong>${escape(handle)}</strong>.</p>
  <ul>
    <li>Read your archive, lists and stats</li>
    <li>Add and update titles, and log what you watch</li>
    <li>Delete titles, lists and watch history</li>
  </ul>
  <form method="post">
    <input type="hidden" name="state" value="${escape(state)}">
    <button name="decision" value="deny">Cancel</button>
    <button name="decision" value="allow" class="go">Allow</button>
  </form>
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
