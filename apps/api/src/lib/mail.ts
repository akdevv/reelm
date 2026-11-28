import { and, eq, lt } from "drizzle-orm";
import type { Context } from "hono";

import type { DB } from "@/db";
import { publicOrigin } from "@/lib/login";
import type { App } from "@/lib/session";
import { emailTokens } from "@/schema";

/**
 * Email, through Resend's HTTP API. One fetch, no SDK.
 *
 * Optional like Google is: without RESEND_API_KEY nothing is sent, the routes that need
 * mail say it is switched off, and in dev the link is printed to the wrangler console
 * instead, so the flows can still be clicked through locally.
 */
export const mailEnabled = (env: CloudflareBindings) => !!env.RESEND_API_KEY && !!env.MAIL_FROM;

interface Mail {
  to: string;
  subject: string;
  /** Plain text first: it is what most of these will be read as, and it can't break. */
  text: string;
  html: string;
}

export async function sendMail(env: CloudflareBindings, mail: Mail) {
  if (!mailEnabled(env)) {
    console.log(`mail off, would send to ${mail.to}: ${mail.subject}\n${mail.text}`);
    return false;
  }
  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ from: env.MAIL_FROM, ...mail }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (cause) {
    // Mail runs after the response in waitUntil, where a throw would go nowhere useful.
    console.error("resend unreachable", cause);
    return false;
  }
  if (!res.ok) {
    console.error(`resend refused: ${res.status} ${await res.text().catch(() => "")}`);
    return false;
  }
  return true;
}

const LIFETIME = { reset: 60 * 60_000, verify: 7 * 24 * 60 * 60_000 } as const;
export type Purpose = keyof typeof LIFETIME;

const sha256 = async (text: string) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");

/** A fresh link token. Any earlier unused one for the same purpose stops working. */
export async function issueToken(database: DB, userId: number, purpose: Purpose, email: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await database
    .delete(emailTokens)
    .where(and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose)));
  await database.insert(emailTokens).values({
    tokenHash: await sha256(token),
    userId,
    purpose,
    email,
    expiresAt: new Date(Date.now() + LIFETIME[purpose]).toISOString(),
  });
  return token;
}

/** The token's row if it is real, unexpired and for this purpose — and spent either way. */
export async function redeemToken(database: DB, token: unknown, purpose: Purpose) {
  if (typeof token !== "string" || token.length < 20 || token.length > 100) return null;
  const [row] = await database
    .delete(emailTokens)
    .where(eq(emailTokens.tokenHash, await sha256(token)))
    .returning();
  // Sweep while here: nothing else ever clears expired links.
  await database.delete(emailTokens).where(lt(emailTokens.expiresAt, new Date().toISOString()));
  if (!row || row.purpose !== purpose || Date.parse(row.expiresAt) < Date.now()) return null;
  return row;
}

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

/** One plain layout for every message: a line, a button, the link spelled out. */
function letter(lead: string, action: string, url: string, after: string) {
  const text = `${lead}\n\n${action}: ${url}\n\n${after}\n\n— Reelm`;
  const html = `<!doctype html><html><body style="margin:0;background:#0b0b0b;padding:32px 16px;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
<div style="max-width:440px;margin:0 auto;background:#151515;border:1px solid #2a2a2a;border-radius:10px;padding:28px">
<p style="margin:0 0 20px;font-family:Georgia,serif;font-size:26px;color:#f2f2f0">Reelm<span style="color:#ff6a1f">.</span></p>
<p style="margin:0 0 22px;font-size:15px;line-height:1.55;color:#c9c9c6">${escape(lead)}</p>
<a href="${escape(url)}" style="display:inline-block;background:#ff6a1f;color:#1a0b02;text-decoration:none;font-size:14px;padding:11px 20px;border-radius:6px">${escape(action)}</a>
<p style="margin:22px 0 0;font-size:12.5px;line-height:1.55;color:#8a8a86">${escape(after)}</p>
<p style="margin:14px 0 0;font-size:11.5px;color:#5f5f5b;word-break:break-all">${escape(url)}</p>
</div></body></html>`;
  return { text, html };
}

export async function sendReset(c: Context<App>, database: DB, userId: number, email: string) {
  const token = await issueToken(database, userId, "reset", email);
  const url = `${publicOrigin(c)}/reset?token=${token}`;
  return sendMail(c.env, {
    to: email,
    subject: "Reset your Reelm password",
    ...letter(
      "Someone asked to reset the password for this address on Reelm. If it was you, the link below works for the next hour.",
      "Choose a new password",
      url,
      "If it wasn't you, ignore this email. Your password stays as it is.",
    ),
  });
}

export async function sendVerify(c: Context<App>, database: DB, userId: number, email: string) {
  const token = await issueToken(database, userId, "verify", email);
  const url = `${publicOrigin(c)}/api/auth/verify?token=${token}`;
  return sendMail(c.env, {
    to: email,
    subject: "Confirm your email for Reelm",
    ...letter(
      "Confirm this is your address, so you can reset your password if you ever need to and connect Google with the same email.",
      "Confirm my email",
      url,
      "If you didn't sign up for Reelm, ignore this email and nothing happens.",
    ),
  });
}
