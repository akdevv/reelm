import { eq } from "drizzle-orm";
import type { User } from "@reelm/shared";

import type { DB } from "@/db";
import { hasGithub, noGithub, uniqueHandle, verifiedOwner } from "@/lib/login";
import { normaliseEmail } from "@/lib/password";
import { passwords, users } from "@/schema";

/**
 * Turning "GitHub, or Google, says this is person X" into a reelm account.
 *
 * Both providers go through here so the joining rules are written once:
 *
 * 1. The provider's own id is the identity. Seen before, it is the same account.
 * 2. A new id with a *verified* email that a reelm account has also verified joins that
 *    account. This is what makes "I signed up with GitHub, now I tap Google" land on
 *    the archive you already have instead of an empty one.
 * 3. An address that only a password account uses is refused rather than joined. That
 *    password was never proved, so joining would hand whoever typed it a key to your
 *    archive. The owner signs in with the password and adds the provider from Settings.
 * 4. Anything else is a new account.
 */

export type Provider = "github" | "google";

export interface Identity {
  provider: Provider;
  id: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  avatarUrl: string | null;
  /** Where the handle starts: the GitHub login, or the local part of the email. */
  handleSeed: string;
}

const column = { github: users.githubId, google: users.googleId } as const;

const holds = (user: User, provider: Provider) =>
  provider === "github" ? hasGithub(user) : !!user.googleId;

const attach = (identity: Identity) =>
  identity.provider === "github" ? { githubId: identity.id } : { googleId: identity.id };

export async function byProvider(database: DB, provider: Provider, id: string) {
  const [user] = await database.select().from(users).where(eq(column[provider], id));
  return user ?? null;
}

/** The account to sign in, or why there isn't one. */
export async function signInWith(
  database: DB,
  identity: Identity,
): Promise<{ user: User } | { error: "email-password" }> {
  const existing = await byProvider(database, identity.provider, identity.id);
  if (existing) {
    // GitHub has always owned the name and avatar, so it keeps them. Google only fills
    // what nothing else has, rather than swapping your picture depending on the button.
    const fresh =
      identity.provider === "github"
        ? { name: identity.name, avatarUrl: identity.avatarUrl }
        : {
            name: existing.name ?? identity.name,
            avatarUrl: existing.avatarUrl ?? identity.avatarUrl,
          };
    await database.update(users).set(fresh).where(eq(users.id, existing.id));
    return { user: { ...existing, ...fresh } };
  }

  const email = identity.emailVerified ? normaliseEmail(identity.email) : null;

  if (email) {
    const owner = await verifiedOwner(database, email);
    if (owner && !holds(owner, identity.provider)) {
      const joined = {
        ...attach(identity),
        name: owner.name ?? identity.name,
        avatarUrl: owner.avatarUrl ?? identity.avatarUrl,
      };
      await database.update(users).set(joined).where(eq(users.id, owner.id));
      return { user: { ...owner, ...joined } };
    }

    if (!owner) {
      const [squatted] = await database
        .select({ userId: passwords.userId })
        .from(passwords)
        .where(eq(passwords.email, email));
      if (squatted) return { error: "email-password" };
    }
  }

  const [user] = await database
    .insert(users)
    .values({
      githubId: identity.provider === "github" ? identity.id : noGithub(),
      googleId: identity.provider === "google" ? identity.id : null,
      handle: await uniqueHandle(database, identity.handleSeed),
      name: identity.name,
      email: identity.email,
      emailVerified: !!email,
      avatarUrl: identity.avatarUrl,
    })
    .returning();
  return { user };
}

/**
 * Adds a provider to the account that is signed in. Refused when that provider account
 * already belongs to somebody else — moving it would quietly empty their way back in.
 */
export async function linkTo(database: DB, user: User, identity: Identity) {
  const other = await byProvider(database, identity.provider, identity.id);
  if (other) return other.id === user.id ? "linked" : "taken";

  const email = identity.emailVerified ? normaliseEmail(identity.email) : null;
  await database
    .update(users)
    .set({
      ...attach(identity),
      // An account with no address, or one nobody proved, takes the provider's proven one.
      ...(email && (!user.email || !user.emailVerified) ? { email, emailVerified: true } : {}),
      avatarUrl: user.avatarUrl ?? identity.avatarUrl,
      name: user.name ?? identity.name,
    })
    .where(eq(users.id, user.id));
  return "linked";
}
