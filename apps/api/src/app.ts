import { Hono } from "hono";

import auth from "@/routes/auth";
import connections from "@/routes/connections";
import data from "@/routes/data";
import friends from "@/routes/friends";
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
import { requireUser, session, type App } from "@/lib/session";

const app = new Hono<App>();

app.onError(onError);

/** Open to signed-out visitors: auth itself, and error reports from any page. */
const open = (path: string) => path.startsWith("/api/auth") || path.startsWith("/api/errors");

// Resolves the cookie for every API route, including the open ones — /api/auth/me has
// to be able to answer "nobody" rather than 401.
//
// And for the consent screen, which is not under /api but is the one page whose whole
// job is knowing who you are. Without this it reads every visitor as signed out and
// sends them to GitHub, which sends them back here, forever.
app.use("/api/*", session);
app.use("/oauth/*", session);
app.use("/api/*", (c, next) => (open(c.req.path) ? next() : requireUser(c, next)));
// Reads may name a friend's archive with ?user=<handle>. Resolved once, here, so no
// route has to ask the question and none of them can forget to.
app.use("/api/*", (c, next) => (open(c.req.path) ? next() : archiveOwner(c, next)));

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

// The consent screen an MCP client sends people to. Outside /api because it is a page a
// person looks at, not an endpoint, and so outside the session guard above — arriving
// signed out is the normal case, not an error.
app.route("/oauth", oauth);
app.route("/api/auth", auth);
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
app.route("/api", data);

export default app;
