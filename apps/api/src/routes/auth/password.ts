import { and, eq } from "drizzle-orm";
import { Hono, type Context } from "hono";

import { db, type DB } from "@/db";
import { emailTaken, landing, methodCount, noGithub, uniqueHandle } from "@/lib/login";
import {
  burnTime,
  hashPassword,
  needsRehash,
  normaliseEmail,
  passwordProblem,
  verifyPassword,
} from "@/lib/password";
import { rateLimit } from "@/lib/limit";
import { mailEnabled, redeemToken, sendReset, sendVerify } from "@/lib/mail";
import { requireUser, startSession, type App } from "@/lib/session";
import { clearFailures, recordFailure, throttled, type ThrottleKey } from "@/lib/throttle";
import { passwords, sessions, users } from "@/schema";

/**
 * Email and password: signing up, signing in, and setting one on an account that came
 * in through GitHub or Google.
 *
 * Forgetting it and proving the address both go by email (lib/mail.ts), and both are
 * switched off cleanly when no mail sender is configured.
 */
const app = new Hono<App>();

const WRONG = "That email and password don't match.";
const TAKEN = "There's already an account with this email. Sign in instead.";

/**
 * JSON or nothing. A cross-site HTML form can only post form encodings or text/plain,
 * so insisting on JSON is what stops another site from signing you into its account.
 */
async function body(c: Context<App>) {
  if (!c.req.header("content-type")?.includes("application/json")) return null;
  const parsed = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  return parsed && typeof parsed === "object" ? parsed : null;
}

const ip = (c: Context<App>) => c.req.header("cf-connecting-ip") ?? "local";

app.post("/signup", rateLimit("AUTH_LIMIT"), async (c) => {
  const input = await body(c);
  if (!input) return c.json({ error: "expected a JSON body" }, 415);

  const email = normaliseEmail(input.email);
  if (!email) return c.json({ error: "Enter a valid email address." }, 400);
  const problem = passwordProblem(input.password);
  if (problem) return c.json({ error: problem }, 400);
  const name = typeof input.name === "string" ? input.name.trim().slice(0, 80) || null : null;

  const database = db(c.env.DB);
  if (await emailTaken(database, email)) return c.json({ error: TAKEN }, 409);

  const hash = await hashPassword(input.password as string);
  const [user] = await database
    .insert(users)
    .values({
      githubId: noGithub(),
      handle: await uniqueHandle(database, email.split("@")[0]),
      name,
      email,
      // Typed into a form. Nobody has proved it, so it joins nothing — see identity.ts.
      emailVerified: false,
    })
    .returning();

  try {
    await database.insert(passwords).values({ userId: user.id, email, hash });
  } catch {
    // Two sign-ups racing on the same address: the unique index picked a winner, and
    // the loser's half-made account must not be left behind.
    await database.delete(users).where(eq(users.id, user.id));
    return c.json({ error: TAKEN }, 409);
  }

  // After the response: a slow mail API should not hold up the sign-up.
  if (mailEnabled(c.env)) c.executionCtx.waitUntil(sendVerify(c, database, user.id, email));

  await startSession(c, database, user.id);
  return c.json({ redirect: landing(c) }, 201);
});

app.post("/login", async (c) => {
  const input = await body(c);
  if (!input) return c.json({ error: "expected a JSON body" }, 415);

  const email = normaliseEmail(input.email);
  const password = typeof input.password === "string" ? input.password : "";
  if (!email || !password) return c.json({ error: WRONG }, 401);

  const database = db(c.env.DB);
  const keys: ThrottleKey[] = [
    { kind: "email", value: email },
    { kind: "ip", value: ip(c) },
  ];
  if (await throttled(database, keys))
    return c.json({ error: "Too many tries. Wait a few minutes and try again." }, 429);

  const [row] = await database.select().from(passwords).where(eq(passwords.email, email));
  const ok = row ? await verifyPassword(password, row.hash) : (await burnTime(password), false);

  if (!row || !ok) {
    await recordFailure(database, keys);
    return c.json({ error: WRONG }, 401);
  }

  await clearFailures(database, keys[0]);
  if (needsRehash(row.hash)) {
    await database
      .update(passwords)
      .set({ hash: await hashPassword(password), updatedAt: new Date().toISOString() })
      .where(eq(passwords.userId, row.userId));
  }

  await startSession(c, database, row.userId);
  return c.json({ redirect: landing(c) });
});

/**
 * Set or change the password on the signed-in account. Changing one needs the current
 * one, so a session left open on a shared laptop is not a way to take the account over.
 */
app.put("/password", requireUser, async (c) => {
  const input = await body(c);
  if (!input) return c.json({ error: "expected a JSON body" }, 415);

  const user = c.get("user")!;
  const problem = passwordProblem(input.password);
  if (problem) return c.json({ error: problem }, 400);

  const database = db(c.env.DB);
  const [existing] = await database.select().from(passwords).where(eq(passwords.userId, user.id));

  const email = normaliseEmail(input.email ?? existing?.email ?? user.email);
  if (!email) return c.json({ error: "Enter the email you'll sign in with." }, 400);

  if (existing) {
    const keys: ThrottleKey[] = [{ kind: "email", value: existing.email }];
    if (await throttled(database, keys))
      return c.json({ error: "Too many tries. Wait a few minutes and try again." }, 429);
    const current = typeof input.current === "string" ? input.current : "";
    if (!(await verifyPassword(current, existing.hash))) {
      await recordFailure(database, keys);
      return c.json({ error: "Your current password isn't right." }, 403);
    }
  }

  if (email !== existing?.email && (await emailTaken(database, email, user.id)))
    return c.json({ error: "Another account already signs in with this email." }, 409);

  const hash = await hashPassword(input.password as string);
  const now = new Date().toISOString();
  try {
    await database
      .insert(passwords)
      .values({ userId: user.id, email, hash })
      .onConflictDoUpdate({ target: passwords.userId, set: { email, hash, updatedAt: now } });
  } catch {
    return c.json({ error: "Another account already signs in with this email." }, 409);
  }

  // An account with no address on file takes the one it now signs in with.
  if (!user.email) await database.update(users).set({ email }).where(eq(users.id, user.id));

  return c.json({ password: { email } });
});

app.delete("/password", requireUser, async (c) => {
  const user = c.get("user")!;
  const database = db(c.env.DB);
  if ((await methodCount(database, user)) < 2)
    return c.json({ error: "Add another way to sign in first." }, 400);

  await database.delete(passwords).where(eq(passwords.userId, user.id));
  return c.json({ password: null });
});

/**
 * "I forgot my password". Always the same answer, sent at the same speed, whether or
 * not there is an account: the mail goes out after the response, so neither the words
 * nor the timing say which addresses are registered.
 */
app.post("/forgot", rateLimit("AUTH_LIMIT"), async (c) => {
  if (!mailEnabled(c.env))
    return c.json({ error: "Password reset isn't set up on this server." }, 503);
  const input = await body(c);
  if (!input) return c.json({ error: "expected a JSON body" }, 415);
  const email = normaliseEmail(input.email);
  if (!email) return c.json({ error: "Enter a valid email address." }, 400);

  const database = db(c.env.DB);
  const [row] = await database.select().from(passwords).where(eq(passwords.email, email));
  if (row) c.executionCtx.waitUntil(sendReset(c, database, row.userId, email));
  return c.json({ ok: true });
});

/**
 * The link from that email. Sets the new password, counts as proving the address, and
 * signs out every other session — whoever knew the old password is now locked out,
 * connected apps included, which is the point of resetting it.
 */
app.post("/reset", async (c) => {
  const input = await body(c);
  if (!input) return c.json({ error: "expected a JSON body" }, 415);
  const problem = passwordProblem(input.password);
  if (problem) return c.json({ error: problem }, 400);

  const database = db(c.env.DB);
  const token = await redeemToken(database, input.token, "reset");
  if (!token)
    return c.json({ error: "That link has expired or was already used. Ask for a new one." }, 400);

  const [row] = await database
    .update(passwords)
    .set({
      hash: await hashPassword(input.password as string),
      updatedAt: new Date().toISOString(),
    })
    .where(and(eq(passwords.userId, token.userId), eq(passwords.email, token.email)))
    .returning();
  if (!row)
    return c.json({ error: "That link has expired or was already used. Ask for a new one." }, 400);

  await proveEmail(database, token.userId, token.email);
  await database.delete(sessions).where(eq(sessions.userId, token.userId));
  await clearFailures(database, { kind: "email", value: token.email });
  await startSession(c, database, token.userId);
  return c.json({ redirect: "/" });
});

/** The confirm link. A GET because it is clicked from a mail client. */
app.get("/verify", async (c) => {
  const database = db(c.env.DB);
  const token = await redeemToken(database, c.req.query("token"), "verify");
  if (!token) return c.redirect("/settings?error=verify-expired");
  await proveEmail(database, token.userId, token.email);
  return c.redirect("/settings?verified=1");
});

/** Send the confirm link again, from Settings. */
app.post("/verify/send", requireUser, rateLimit("AUTH_LIMIT"), async (c) => {
  if (!mailEnabled(c.env)) return c.json({ error: "Email isn't set up on this server." }, 503);
  const user = c.get("user")!;
  const database = db(c.env.DB);
  const [row] = await database.select().from(passwords).where(eq(passwords.userId, user.id));
  const email = row?.email ?? normaliseEmail(user.email);
  if (!email) return c.json({ error: "There's no email on this account to confirm." }, 400);
  if (user.emailVerified && normaliseEmail(user.email) === email) return c.json({ ok: true });

  const sent = await sendVerify(c, database, user.id, email);
  return sent
    ? c.json({ ok: true })
    : c.json({ error: "Couldn't send the email. Try again." }, 502);
});

/**
 * Marks an address proven for the account — but only while it is still the account's
 * address. A link for an email the account has since moved away from proves nothing.
 */
async function proveEmail(database: DB, userId: number, email: string) {
  const [user] = await database.select().from(users).where(eq(users.id, userId));
  if (!user) return;
  const current = normaliseEmail(user.email);
  if (current && current !== email) return;
  await database
    .update(users)
    .set({ email: user.email ?? email, emailVerified: true })
    .where(eq(users.id, userId));
}

export default app;
