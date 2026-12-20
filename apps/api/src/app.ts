import { Hono } from "hono";

import account from "@/routes/account";
import connections from "@/routes/connections";
import data from "@/routes/data";
import friends from "@/routes/friends";
import imports from "@/routes/imports";
import items from "@/routes/items";
import lists from "@/routes/lists";
import meta from "@/routes/meta";
import reccs from "@/routes/reccs";
import stats from "@/routes/stats";
import tmdb from "@/routes/tmdb";
import users from "@/routes/users";
import watch from "@/routes/watch";
import oauth from "@/routes/oauth";
import errors from "@/routes/errors";
import { onError } from "@/lib/errors";
import { archiveOwner } from "@/lib/owner";
import { rateLimit } from "@/lib/limit";
import { authFor, requireUser, session, type App } from "@/lib/session";
import { mailEnabled } from "@/lib/mail";
import { importLocked } from "@/lib/import";
import { db } from "@/db";
import { viewer } from "@/lib/owner";

const app = new Hono<App>();

app.onError(onError);

const isAuth = (path: string) => path.startsWith("/api/auth/");

/** Open to signed-out visitors: auth, the login page's config, and error reports. */
const open = (path: string) =>
  isAuth(path) || path === "/api/config" || path.startsWith("/api/errors");

// These cost money or mailbox space, so Cloudflare's limiter runs before Better Auth's own limits.
for (const path of ["/sign-up/email", "/request-password-reset", "/send-verification-email"])
  app.post(`/api/auth${path}`, rateLimit("AUTH_LIMIT"));

// Better Auth handles these before the session middleware, which could clear a fresh sign-in cookie.
app.on(["GET", "POST"], "/api/auth/*", (c) => authFor(c).handler(c.req.raw));

// Resolves the session for every other API route.
// Also for the consent screen, or it sees everyone as signed out and loops through login.
app.use("/api/*", session);
app.use("/oauth/*", session);
app.use("/api/*", (c, next) => (open(c.req.path) ? next() : requireUser(c, next)));
// Resolves `?user=<handle>` once here, so no route can forget to check it.
app.use("/api/*", (c, next) => (open(c.req.path) ? next() : archiveOwner(c, next)));

// No writes while an import runs: they'd collide with its batches. Reads continue. Covers MCP tools too.
const writes = ["/api/items", "/api/items/*", "/api/watch", "/api/watch/*", "/api/import"];
for (const path of writes)
  app.on(["POST", "PATCH", "PUT", "DELETE"], path, async (c, next) => {
    if (await importLocked(db(c.env.DB), viewer(c).id))
      return c.json({ error: "An import is running. Editing is paused until it finishes." }, 423);
    await next();
  });

/** Which features are on, so the login page only offers what works. */
app.get("/api/config", (c) =>
  c.json({
    google: !!c.env.GOOGLE_CLIENT_ID && !!c.env.GOOGLE_CLIENT_SECRET,
    mail: mailEnabled(c.env),
  }),
);

app.get("/", (c) =>
  c.json({
    name: "reelm",
    description: "A personal film and TV archive.",
  }),
);

app.get("/health", async (c) => {
  await c.env.DB.prepare("SELECT 1").first();
  return c.json({ status: "ok" });
});

// The MCP consent screen. Outside /api and the session guard: arriving signed out is normal.
app.route("/oauth", oauth);
app.route("/api/account", account);
app.route("/api/errors", errors);
app.route("/api/connections", connections);
app.route("/api/items", items);
app.route("/api/watch", watch);
app.route("/api/meta", meta);
app.route("/api/tmdb", tmdb);
app.route("/api/stats", stats);
app.route("/api/reccs", reccs);
app.route("/api/users", users);
app.route("/api/friends", friends);
app.route("/api/lists", lists);
app.route("/api/imports", imports);
app.route("/api", data);

export default app;
