import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createEmailVerificationToken } from "better-auth/api";
import { lastLoginMethod } from "better-auth/plugins";
import { bearer } from "better-auth/plugins/bearer";
import { and, eq } from "drizzle-orm";

import { db, type DB } from "@/db";
import { mailEnabled, sendExisting, sendReset, sendVerify } from "@/lib/mail";
import { MAX_LENGTH, MIN_LENGTH, hashPassword, verifyPassword } from "@/lib/password";
import { accounts, rateLimits, sessions, users, verifications } from "@/schema";

const DAY = 24 * 60 * 60;
const CONFIRM_FOR = 7 * DAY;

/** Same-site paths only; anything else becomes "/". */
const localPath = (path: unknown) =>
  typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/";

/** Handles are permanent (they're in URLs), so find a free one based on the email. */
async function uniqueHandle(database: DB, seed: string) {
  const base =
    seed
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "")
      .slice(0, 30) || "user";

  for (let n = 0; n < 100; n++) {
    const handle = n === 0 ? base : `${base}-${n}`;
    const [taken] = await database
      .select({ id: users.id })
      .from(users)
      .where(eq(users.handle, handle));
    if (!taken) return handle;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Signing up again on an unconfirmed email: keep the newest password and send a fresh link.
 *
 * ponytail: someone else signing up in that window sets the password the link confirms.
 * A reset or Google sign-in undoes it.
 */
async function resignUp(
  env: CloudflareBindings,
  database: DB,
  origin: string,
  user: { id: string; email: string },
  request: Request | undefined,
) {
  const body = (await request?.json().catch(() => null)) as {
    password?: unknown;
    callbackURL?: unknown;
  } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length >= MIN_LENGTH && password.length <= MAX_LENGTH) {
    await database
      .update(accounts)
      .set({ password: await hashPassword(password), updatedAt: new Date() })
      .where(and(eq(accounts.userId, user.id), eq(accounts.providerId, "credential")));
  }
  const token = await createEmailVerificationToken(
    env.BETTER_AUTH_SECRET,
    user.email,
    undefined,
    CONFIRM_FOR,
    { userId: user.id },
  );
  const landing = encodeURIComponent(localPath(body?.callbackURL));
  await sendVerify(
    env,
    user.email,
    `${origin}/api/auth/verify-email?token=${token}&callbackURL=${landing}`,
  );
}

/**
 * Built per request: a Worker only gets its bindings inside fetch.
 * `origin` is the browser's address (Vite on :5173 in dev). Email links and Google's callback use it.
 * Passwords use our PBKDF2 (lib/password.ts); the default scrypt is too slow for a Worker.
 */
export function createAuth(
  env: CloudflareBindings,
  origin: string,
  ctx?: { waitUntil(work: Promise<unknown>): void },
) {
  const database = db(env.DB);
  const mail = mailEnabled(env);
  // Send mail after the response, so timing doesn't reveal whether an account exists.
  const later = (work: Promise<unknown>) => (ctx ? ctx.waitUntil(work) : work);

  return betterAuth({
    appName: "Reelm",
    baseURL: origin,
    basePath: "/api/auth",
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [origin],
    database: drizzleAdapter(database, {
      provider: "sqlite",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        rateLimit: rateLimits,
      },
    }),

    emailAndPassword: {
      enabled: true,
      // No sign-in until the email is confirmed. Only when mail is on, or nobody could get in.
      requireEmailVerification: mail,
      minPasswordLength: MIN_LENGTH,
      maxPasswordLength: MAX_LENGTH,
      password: {
        hash: hashPassword,
        verify: ({ hash, password }) => verifyPassword(password, hash),
      },
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      // Same answer for new and taken emails; the owner is told by email.
      onExistingUserSignUp: async ({ user }, request) => {
        if (user.emailVerified) {
          later(sendExisting(env, user.email, `${origin}/login`));
          return;
        }
        later(resignUp(env, database, origin, user, request));
      },
      // The reset link proves the inbox, so it confirms the email too.
      onPasswordReset: async ({ user }) => {
        if (!user.emailVerified)
          await database
            .update(users)
            .set({ emailVerified: true, updatedAt: new Date() })
            .where(eq(users.id, user.id));
      },
      sendResetPassword: async ({ user, url }) => {
        later(sendReset(env, user.email, url));
      },
    },
    emailVerification: {
      sendOnSignUp: mail,
      sendOnSignIn: mail,
      autoSignInAfterVerification: true,
      expiresIn: CONFIRM_FOR,
      sendVerificationEmail: async ({ user, url }) => {
        later(sendVerify(env, user.email, url));
      },
    },

    socialProviders:
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
        ? {
            google: {
              clientId: env.GOOGLE_CLIENT_ID,
              clientSecret: env.GOOGLE_CLIENT_SECRET,
              // Always ask which Google account to use.
              prompt: "select_account",
            },
          }
        : {},
    account: {
      // Google proves the email, so it may join an unconfirmed account. The hook below drops that account's password first.
      accountLinking: { enabled: true, requireLocalEmailVerified: false },
    },

    session: { expiresIn: 30 * DAY, updateAge: DAY },

    user: {
      // Deleting cascades to everything the user owns. Without a password, Better Auth needs a session under a day old.
      deleteUser: { enabled: true },
      additionalFields: {
        handle: { type: "string", required: false, input: false },
      },
    },
    databaseHooks: {
      account: {
        create: {
          before: async (account) => {
            if (account.providerId === "credential") return;
            const [owner] = await database
              .select({ verified: users.emailVerified })
              .from(users)
              .where(eq(users.id, account.userId));
            if (!owner || owner.verified) return;
            // That password was set without proving the email.
            await database
              .delete(accounts)
              .where(
                and(eq(accounts.userId, account.userId), eq(accounts.providerId, "credential")),
              );
            await database.delete(sessions).where(eq(sessions.userId, account.userId));
          },
        },
      },
      user: {
        delete: {
          // Grants live in KV, which the database cascade can't reach.
          before: async (user) => {
            const provider = env.OAUTH_PROVIDER;
            if (!provider) return;
            let cursor: string | undefined;
            do {
              const page = await provider.listUserGrants(user.id, { cursor });
              await Promise.all(page.items.map((grant) => provider.revokeGrant(grant.id, user.id)));
              cursor = page.cursor;
            } while (cursor);
          },
        },
        create: {
          before: async (user) => ({
            data: { ...user, handle: await uniqueHandle(database, user.email.split("@")[0]) },
          }),
        },
      },
    },

    rateLimit: {
      // Off outside production by default.
      enabled: true,
      // Workers don't share memory, so counts live in D1.
      storage: "database",
      window: 60,
      max: 100,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/change-password": { window: 60, max: 5 },
        "/request-password-reset": { window: 300, max: 3 },
        "/send-verification-email": { window: 300, max: 3 },
      },
    },
    advanced: {
      // x-forwarded-for can be faked by the client.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
    },

    plugins: [
      // MCP calls send the session token as a bearer token.
      bearer(),
      // Remembers Google vs email for the login page.
      lastLoginMethod(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;
