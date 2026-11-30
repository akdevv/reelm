import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";

import { anon, api, json, reset } from "./helpers";

const send = (path: string, body: unknown, cookie = "") =>
  anon(path, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });

/** Catches what would have gone to Resend, and lets everything else fail loudly. */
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

/** Mail goes out after the response, so give waitUntil a moment to land. */
async function nextMail(mails: unknown[], count = 1) {
  for (let i = 0; i < 50 && mails.length < count; i++) await new Promise((r) => setTimeout(r, 20));
  expect(mails.length).toBeGreaterThanOrEqual(count);
}

const tokenIn = (text: string) => /token=([A-Za-z0-9_-]+)/.exec(text)?.[1] ?? "";
const sid = (res: Response) => /sid=([^;]+)/.exec(res.headers.get("set-cookie") ?? "")?.[1];

describe("config", () => {
  it("says what this server can do", async () => {
    expect(await json(await anon("/api/auth/config"))).toEqual({
      github: true,
      google: true,
      mail: true,
    });
  });
});

describe("password reset", () => {
  it("mails a link that sets a new password and signs out everywhere else", async () => {
    await reset();
    const mails = stubMail();
    const signup = await send("/api/auth/signup", { email: "a@b.co", password: "old password" });
    const oldSession = sid(signup);
    await nextMail(mails); // the confirm email

    const res = await send("/api/auth/forgot", { email: "A@b.co" });
    expect(await json(res)).toEqual({ ok: true });
    await nextMail(mails, 2);
    expect(mails[1].subject).toMatch(/reset/i);

    const done = await send("/api/auth/reset", {
      token: tokenIn(mails[1].text),
      password: "new password",
    });
    expect(done.status).toBe(200);

    // The session from before the reset is gone; the new password works.
    const me = await anon("/api/auth/me", { headers: { cookie: `sid=${oldSession}` } });
    expect(await json(me)).toBeNull();
    expect(
      (await send("/api/auth/login", { email: "a@b.co", password: "new password" })).status,
    ).toBe(200);

    // A link works once.
    const again = await send("/api/auth/reset", {
      token: tokenIn(mails[1].text),
      password: "third password",
    });
    expect(again.status).toBe(400);
  });

  it("answers the same for an address with no account, and sends nothing", async () => {
    await reset();
    const mails = stubMail();
    const res = await send("/api/auth/forgot", { email: "ghost@b.co" });
    expect(await json(res)).toEqual({ ok: true });
    await new Promise((r) => setTimeout(r, 100));
    expect(mails).toHaveLength(0);
  });

  it("refuses an expired link", async () => {
    await reset();
    const mails = stubMail();
    await send("/api/auth/signup", { email: "a@b.co", password: "old password" });
    await send("/api/auth/forgot", { email: "a@b.co" });
    await nextMail(mails, 2);
    await env.DB.prepare("update email_token set expires_at = '2020-01-01T00:00:00.000Z'").run();

    const res = await send("/api/auth/reset", {
      token: tokenIn(mails[1].text),
      password: "new password",
    });
    expect(res.status).toBe(400);
  });
});

describe("confirming an email", () => {
  it("is sent on sign-up, and the link marks the address verified", async () => {
    await reset();
    const mails = stubMail();
    await send("/api/auth/signup", { email: "a@b.co", password: "a password" });
    await nextMail(mails);
    expect(mails[0].to).toBe("a@b.co");

    const res = await anon(`/api/auth/verify?token=${tokenIn(mails[0].text)}`, {
      redirect: "manual",
    });
    expect(res.headers.get("location")).toBe("/settings?verified=1");

    const row = await env.DB.prepare(
      "select email_verified from user where email = 'a@b.co'",
    ).first();
    expect(row?.email_verified).toBe(1);
  });

  it("can be sent again from Settings", async () => {
    await reset();
    const mails = stubMail();
    await api("/api/auth/password", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "t@b.co", password: "a password" }),
    });
    const res = await api("/api/auth/verify/send", { method: "POST" });
    expect(res.status).toBe(200);
    expect(mails.at(-1)?.to).toBe("t@b.co");
  });
});
