import { eq } from "drizzle-orm";
import { Hono } from "hono";
import type { SignInMethods } from "@reelm/shared";

import { db } from "@/db";
import { hasGithub, methodCount, noGithub } from "@/lib/login";
import { mailEnabled } from "@/lib/mail";
import { publicUser, endSession, requireUser, type App } from "@/lib/session";
import github from "@/routes/auth/github";
import google from "@/routes/auth/google";
import password from "@/routes/auth/password";
import { passwords, users } from "@/schema";

/**
 * Everything about getting in and out. Three ways in — GitHub, Google, an email and a
 * password — each in its own file, all ending in the same `startSession`.
 */
const app = new Hono<App>();

app.route("/", github);
app.route("/", google);
app.route("/", password);

app.get("/me", (c) => {
  const user = c.get("user");
  return c.json(user ? publicUser(user) : null);
});

app.post("/logout", async (c) => {
  await endSession(c, db(c.env.DB));
  return c.json({ ok: true });
});

/** What this server can do, so the login page only offers what works. */
app.get("/config", (c) =>
  c.json({
    github: !!c.env.GITHUB_CLIENT_ID && !!c.env.GITHUB_CLIENT_SECRET,
    google: !!c.env.GOOGLE_CLIENT_ID && !!c.env.GOOGLE_CLIENT_SECRET,
    mail: mailEnabled(c.env),
  }),
);

app.get("/methods", requireUser, async (c) => {
  const user = c.get("user")!;
  const [row] = await db(c.env.DB)
    .select({ email: passwords.email })
    .from(passwords)
    .where(eq(passwords.userId, user.id));

  return c.json<SignInMethods>({
    github: hasGithub(user),
    google: !!user.googleId,
    password: row
      ? {
          email: row.email,
          verified: user.emailVerified && user.email?.toLowerCase() === row.email,
        }
      : null,
  });
});

/** Disconnect a provider. Never the last way in — that would lock the archive for good. */
app.delete("/:provider{github|google}", requireUser, async (c) => {
  const user = c.get("user")!;
  const database = db(c.env.DB);
  if ((await methodCount(database, user)) < 2)
    return c.json({ error: "Add another way to sign in first." }, 400);

  await database
    .update(users)
    .set(c.req.param("provider") === "github" ? { githubId: noGithub() } : { googleId: null })
    .where(eq(users.id, user.id));
  return c.json({ ok: true });
});

export default app;
