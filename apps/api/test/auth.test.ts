import { env } from "cloudflare:test";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuth } from "@/lib/auth";

import { anon, api, json, reset } from "./helpers";

/** Better Auth does the work; these test our wiring around it. */

const ORIGIN = "http://test";
const DAY_MS = 24 * 60 * 60 * 1000;
// The test env lacks the OAuth provider binding; createAuth never reads it.
const bindings = env as unknown as CloudflareBindings;
const COOKIE = "better-auth.session_token";

/** A new IP per test, so rate limits don't carry over. */
let ip = 0;
const nextIp = () => `203.0.113.${++ip}`;
let from = nextIp();

const send = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  anon(path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: ORIGIN,
      "cf-connecting-ip": from,
      ...headers,
    },
    body: JSON.stringify(body),
  });

const signUp = (email: string, password = "a long password", name = "") =>
  send("/api/auth/sign-up/email", { email, password, name });
const signIn = (email: string, password: string) =>
  send("/api/auth/sign-in/email", { email, password });

/** Signs up, marks the email confirmed in the DB, and signs in. */
async function member(email: string, password = "a long password") {
  await signUp(email, password);
  await env.DB.prepare("update user set email_verified = 1 where email = ?")
    .bind(email.toLowerCase())
    .run();
  from = nextIp();
  return signIn(email, password);
}

const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

const cookieOf = (res: Response) =>
  res.headers
    .getSetCookie()
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.split(";")[0];

const withCookie = (cookie: string | undefined, path: string) =>
  anon(path, { headers: { cookie: cookie ?? "" } });

/** Catches Resend calls; any other fetch fails. */
function stubMail() {
  const mails: { to: string; subject: string; text: string }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === "https://api.resend.com/emails") {
        mails.push(JSON.parse(String(init?.body)));
        return Response.json({ id: "mail_1" });
      }
      throw new Error(`unstubbed call: ${input}`);
    }),
  );
  return mails;
}

/** Mail is sent after the response, so wait for it. */
async function nextMail(mails: unknown[], count = 1) {
  for (let i = 0; i < 50 && mails.length < count; i++) await new Promise((r) => setTimeout(r, 20));
  expect(mails.length).toBeGreaterThanOrEqual(count);
}

/** The emailed link as a path. */
const linkIn = (text: string) => {
  const url = new URL(/(https?:\/\/\S+)/.exec(text)![1]);
  return url.pathname + url.search;
};

beforeEach(async () => {
  from = nextIp();
  await reset();
});

describe("config", () => {
  it("says what this server can do", async () => {
    expect(await json(await anon("/api/config"))).toEqual({ google: true, mail: true });
  });
});

describe("email and password", () => {
  it("signs up with our hash, a handle from the email, and a working cookie", async () => {
    stubMail();
    const res = await signUp("Ada.L@b.co", "a long password", "Ada");
    expect(res.status).toBe(200);
    expect(cookieOf(res)).toBeUndefined();

    const user = await env.DB.prepare("select * from user where email = 'ada.l@b.co'").first();
    expect(user).toMatchObject({ handle: "adal", name: "Ada", email_verified: 0 });

    const account = await env.DB.prepare(
      "select provider_id, password from account where user_id = ?",
    )
      .bind(user!.id)
      .first<{ provider_id: string; password: string }>();
    expect(account?.provider_id).toBe("credential");
    expect(account?.password).toMatch(/^pbkdf2-sha256\$100000\$/);

    await env.DB.prepare("update user set email_verified = 1").run();
    from = nextIp();
    const signedIn = await signIn("ada.l@b.co", "a long password");
    expect((await withCookie(cookieOf(signedIn), "/api/items")).status).toBe(200);
  });

  it("keeps handles unique when two emails start the same", async () => {
    stubMail();
    await signUp("sam@one.co");
    await signUp("sam@two.co");
    const { results } = await env.DB.prepare(
      "select handle from user where email like 'sam@%' order by created_at",
    ).all<{ handle: string }>();
    expect(results.map((r) => r.handle)).toEqual(["sam", "sam-1"]);
  });

  it("refuses a short password, and answers a confirmed email like a new one", async () => {
    const mails = stubMail();
    expect((await signUp("a@b.co", "short")).status).toBe(400);
    const first = await member("a@b.co");
    await nextMail(mails);
    const again = await signUp("a@b.co", "another password");
    expect(again.status).toBe(first.status);
    expect(cookieOf(again)).toBeUndefined();

    await nextMail(mails, 2);
    expect(mails[1]).toMatchObject({ to: "a@b.co", subject: "You already have a Reelm account" });
    expect(await count("select count(*) n from user where email = 'a@b.co'")).toBe(1);
    from = nextIp();
    expect((await signIn("a@b.co", "another password")).status).toBe(401);
    expect((await signIn("a@b.co", "a long password")).status).toBe(200);
  });

  it("won't sign in an unconfirmed address, and sends a fresh link", async () => {
    const mails = stubMail();
    await signUp("a@b.co", "right password");
    await nextMail(mails);
    from = nextIp();

    const res = await signIn("a@b.co", "right password");
    expect(res.status).toBe(403);
    expect(await json(res)).toMatchObject({ code: "EMAIL_NOT_VERIFIED" });
    expect(cookieOf(res)).toBeUndefined();
    await nextMail(mails, 2);
    expect(mails[1].subject).toMatch(/confirm/i);
  });

  it("signs in with the right password, and answers a wrong one like an unknown email", async () => {
    stubMail();
    const ok = await member("a@b.co", "right password");
    expect(ok.status).toBe(200);
    expect(cookieOf(ok)).toBeTruthy();

    const wrong = await signIn("a@b.co", "wrong password");
    const nobody = await signIn("ghost@b.co", "wrong password");
    expect(wrong.status).toBe(401);
    expect(nobody.status).toBe(401);
    expect(await json(wrong)).toEqual(await json(nobody));
  });

  it("remembers email as the last way in, readable by the login page, only on success", async () => {
    stubMail();
    const last = (res: Response) =>
      res.headers.getSetCookie().find((c) => c.startsWith("better-auth.last_used_login_method="));

    const cookie = last(await member("a@b.co", "right password"));
    expect(last(await signIn("a@b.co", "wrong password"))).toBeUndefined();
    expect(cookie).toMatch(/^better-auth\.last_used_login_method=email;/);
    expect(cookie).not.toMatch(/HttpOnly/i);
  });

  it("signing out revokes the session, not just the cookie", async () => {
    stubMail();
    const cookie = cookieOf(await member("a@b.co"));
    expect((await withCookie(cookie, "/api/items")).status).toBe(200);
    await anon("/api/auth/sign-out", {
      method: "POST",
      headers: { cookie: cookie!, origin: ORIGIN },
    });
    expect((await withCookie(cookie, "/api/items")).status).toBe(401);
  });

  it("refuses an expired session", async () => {
    await env.DB.prepare("update session set expires_at = 0").run();
    expect((await api("/api/items")).status).toBe(401);
  });

  it("turns away the sixth sign-in from one address inside a minute", async () => {
    stubMail();
    await signUp("a@b.co");
    from = nextIp();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await signIn("a@b.co", "wrong password")).status);
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
    expect(statuses[5]).toBe(429);
  });
});

describe("adding a password to an account without one", () => {
  it("sets it once, and then sign-in works with it", async () => {
    // The seeded user has no password, like a Google sign-up.
    const set = () =>
      api("/api/account/password", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password: "a long password" }),
      });

    expect((await set()).status).toBe(200);
    expect((await signIn("tester@reelm.test", "a long password")).status).toBe(200);
    // Changing an existing password uses a different route.
    expect((await set()).status).toBe(400);
  });
});

describe("password reset", () => {
  it("mails a link that sets a new password and signs out everywhere else", async () => {
    const mails = stubMail();
    const oldCookie = cookieOf(await member("a@b.co", "old password"));
    expect(oldCookie).toBeTruthy();
    await nextMail(mails); // the confirm email

    const asked = await send("/api/auth/request-password-reset", {
      email: "A@b.co",
      redirectTo: "/reset",
    });
    expect(asked.status).toBe(200);
    await nextMail(mails, 2);
    expect(mails[1].subject).toMatch(/reset/i);

    const landing = await anon(linkIn(mails[1].text), { redirect: "manual" });
    const location = new URL(landing.headers.get("location")!, ORIGIN);
    expect(location.pathname).toBe("/reset");
    const token = location.searchParams.get("token")!;

    const done = await send("/api/auth/reset-password", { token, newPassword: "new password" });
    expect(done.status).toBe(200);

    expect((await withCookie(oldCookie, "/api/items")).status).toBe(401);
    from = nextIp();
    expect((await signIn("a@b.co", "new password")).status).toBe(200);
    expect(
      (await send("/api/auth/reset-password", { token, newPassword: "third password" })).ok,
    ).toBe(false);
  });

  it("answers the same for an address with no account, and sends nothing", async () => {
    const mails = stubMail();
    const res = await send("/api/auth/request-password-reset", {
      email: "ghost@b.co",
      redirectTo: "/reset",
    });
    expect(res.status).toBe(200);
    await new Promise((r) => setTimeout(r, 100));
    expect(mails).toHaveLength(0);
  });
});

describe("confirming an email", () => {
  it("is sent on sign-up, and the link marks the address verified", async () => {
    const mails = stubMail();
    await signUp("a@b.co");
    await nextMail(mails);
    expect(mails[0].to).toBe("a@b.co");

    const res = await anon(linkIn(mails[0].text), { redirect: "manual" });
    expect(res.status).toBe(302);

    const row = await env.DB.prepare(
      "select email_verified from user where email = 'a@b.co'",
    ).first();
    expect(row?.email_verified).toBe(1);
  });
});

describe("unconfirmed accounts", () => {
  it("signing up again before confirming sends a fresh link, and the newest password wins", async () => {
    const mails = stubMail();
    await signUp("a@b.co", "first password");
    await nextMail(mails);
    // Same email in different case, new password.
    await signUp("A@B.co", "second password");
    await nextMail(mails, 2);
    expect(mails[1]).toMatchObject({ to: "a@b.co", subject: "Confirm your email for Reelm" });
    expect(await count("select count(*) n from user where email = 'a@b.co'")).toBe(1);

    const res = await anon(linkIn(mails[1].text), { redirect: "manual" });
    expect(res.status).toBe(302);
    expect(cookieOf(res)).toBeTruthy();
    from = nextIp();
    expect((await signIn("a@b.co", "first password")).status).toBe(401);
    expect((await signIn("a@b.co", "second password")).status).toBe(200);
  });

  it("keeps the confirm link's landing page, and refuses anything off-site", async () => {
    const mails = stubMail();
    const signUpTo = (callbackURL: string) =>
      send("/api/auth/sign-up/email", {
        email: "a@b.co",
        password: "a long password",
        name: "",
        callbackURL,
      });
    await signUpTo("/oauth/authorize?client_id=x");
    await nextMail(mails);
    const urlIn = (text: string) => new URL(/(https?:\/\/\S+)/.exec(text)![1]);
    expect(urlIn(mails[0].text).searchParams.get("callbackURL")).toBe(
      "/oauth/authorize?client_id=x",
    );

    // Better Auth's origin check rejects it before any mail is sent.
    expect((await signUpTo("//evil.example/steal")).status).toBe(403);
    await new Promise((r) => setTimeout(r, 100));
    expect(mails).toHaveLength(1);
  });

  it("a confirm link works once; the second click signs nobody in", async () => {
    const mails = stubMail();
    await signUp("a@b.co");
    await nextMail(mails);
    const link = linkIn(mails[0].text);
    expect(cookieOf(await anon(link, { redirect: "manual" }))).toBeTruthy();

    const again = await anon(link, { redirect: "manual" });
    expect(again.status).toBe(302);
    expect(cookieOf(again)).toBeUndefined();
  });

  it("a broken confirm link goes back with an error the login page can read", async () => {
    const res = await anon("/api/auth/verify-email?token=not-a-token&callbackURL=%2F", {
      redirect: "manual",
    });
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toMatch(/^\/\?error=INVALID_TOKEN$/);
    expect(cookieOf(res)).toBeUndefined();
  });

  it("resetting the password confirms the address, since the link proved the inbox", async () => {
    const mails = stubMail();
    await signUp("a@b.co", "forgotten password");
    await nextMail(mails);
    await send("/api/auth/request-password-reset", { email: "a@b.co", redirectTo: "/reset" });
    await nextMail(mails, 2);
    const landing = await anon(linkIn(mails[1].text), { redirect: "manual" });
    const token = new URL(landing.headers.get("location")!, ORIGIN).searchParams.get("token")!;
    expect(
      (await send("/api/auth/reset-password", { token, newPassword: "new password" })).status,
    ).toBe(200);

    from = nextIp();
    expect((await signIn("a@b.co", "new password")).status).toBe(200);
  });

  it("Google moving in drops an unconfirmed password and its sessions", async () => {
    stubMail();
    await signUp("a@b.co", "a stranger's password");
    const [{ id }] = (
      await env.DB.prepare("select id from user where email = 'a@b.co'").all<{ id: string }>()
    ).results;
    // A session from before confirmation was required.
    await env.DB.prepare(
      "insert into session (id, token, user_id, expires_at, created_at, updated_at) values ('s1', 'old', ?, ?, 0, 0)",
    )
      .bind(id, Date.now() + DAY_MS)
      .run();

    const auth = createAuth(bindings, ORIGIN);
    const ctx = await auth.$context;
    await ctx.internalAdapter.createAccount({ userId: id, providerId: "google", accountId: "g-1" });

    expect(await count("select count(*) n from account where provider_id = 'credential'")).toBe(0);
    expect(await count(`select count(*) n from session where user_id = '${id}'`)).toBe(0);
    expect(await count("select count(*) n from account where provider_id = 'google'")).toBe(1);
  });

  it("Google joining a confirmed account keeps its password", async () => {
    stubMail();
    await member("a@b.co");
    const [{ id }] = (
      await env.DB.prepare("select id from user where email = 'a@b.co'").all<{ id: string }>()
    ).results;
    const ctx = await createAuth(bindings, ORIGIN).$context;
    await ctx.internalAdapter.createAccount({ userId: id, providerId: "google", accountId: "g-1" });

    expect(await count("select count(*) n from account where provider_id = 'credential'")).toBe(1);
    expect(await count(`select count(*) n from session where user_id = '${id}'`)).toBeGreaterThan(
      0,
    );
  });
});

describe("google", () => {
  it("starts the flow with PKCE, pointed at Better Auth's callback", async () => {
    const res = await send("/api/auth/sign-in/social", { provider: "google", callbackURL: "/" });
    const { url } = await json<{ url: string }>(res);
    const google = new URL(url);
    expect(google.host).toBe("accounts.google.com");
    expect(google.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/auth/callback/google`);
    expect(google.searchParams.get("code_challenge_method")).toBe("S256");
    expect(google.searchParams.get("prompt")).toBe("select_account");
  });
});
