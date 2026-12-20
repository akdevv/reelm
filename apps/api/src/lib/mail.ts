/**
 * Email through Resend's HTTP API. Optional: without a key nothing is sent, and dev prints the link to the console.
 */
export const mailEnabled = (env: CloudflareBindings) => !!env.RESEND_API_KEY && !!env.MAIL_FROM;

interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

async function sendMail(env: CloudflareBindings, mail: Mail) {
  if (!mailEnabled(env)) {
    console.log(`mail off, would send to ${mail.to}: ${mail.subject}\n${mail.text}`);
    return false;
  }
  let res: Response;
  try {
    res = await fetch(`${env.RESEND_URL ?? "https://api.resend.com"}/emails`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.RESEND_API_KEY}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ from: env.MAIL_FROM, ...mail }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (cause) {
    // Runs after the response, so log instead of throwing.
    console.error("resend unreachable", cause);
    return false;
  }
  if (!res.ok) {
    console.error(`resend refused: ${res.status} ${await res.text().catch(() => "")}`);
    return false;
  }
  return true;
}

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]!);

/** Shared layout. No background or color scheme, so each mail client handles light and dark. */
function letter({
  preview,
  heading,
  body,
  action,
  url,
  after,
}: {
  preview: string;
  heading: string;
  body: string;
  action: string;
  url: string;
  after: string;
}) {
  const text = `${heading}\n\n${body}\n\n${action}: ${url}\n\n${after}\n\nReelm`;
  const serif = "'Instrument Serif',Georgia,'Times New Roman',serif";
  const sans = "Geist,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(heading)}</title></head>
<body style="margin:0;padding:0">
<div style="display:none;max-height:0;overflow:hidden">${escape(preview)}</div>
<div style="max-width:460px;margin:0 auto;padding:40px 24px;font-family:${sans};color:#121212">
<p style="margin:0 0 36px;font-family:${serif};font-size:22px;line-height:1">Reelm<span style="color:#ff6a1f">.</span></p>
<h1 style="margin:0 0 14px;font-family:${serif};font-size:30px;font-weight:400;line-height:1.1;letter-spacing:-0.01em">${escape(heading)}</h1>
<p style="margin:0 0 28px;font-size:15px;line-height:1.6;color:#5c5c5a">${escape(body)}</p>
<a href="${escape(url)}" style="display:inline-block;background:#ff6a1f;color:#140702;text-decoration:none;font-size:14px;font-weight:500;padding:12px 22px;border-radius:6px">${escape(action)}</a>
<p style="margin:28px 0 0;font-size:13px;line-height:1.6;color:#6a6a6d">${escape(after)}</p>
<p style="margin:32px 0 0;padding-top:16px;border-top:1px solid #dedede;font-size:12px;line-height:1.6;color:#8c8c8c">Button not working? Paste this into your browser:<br><a href="${escape(url)}" style="color:#8c8c8c;word-break:break-all">${escape(url)}</a></p>
</div></body></html>`;
  return { text, html };
}

export const sendReset = (env: CloudflareBindings, to: string, url: string) =>
  sendMail(env, {
    to,
    subject: "Reset your Reelm password",
    ...letter({
      preview: "This link works for the next hour.",
      heading: "Reset your password",
      body: "Someone asked to reset the password for this address on Reelm. If it was you, choose a new one below. The link works for the next hour.",
      action: "Choose a new password",
      url,
      after: "If it wasn't you, ignore this email. Your password stays as it is.",
    }),
  });

export const sendVerify = (env: CloudflareBindings, to: string, url: string) =>
  sendMail(env, {
    to,
    subject: "Confirm your email for Reelm",
    ...letter({
      preview: "One click and your archive is open.",
      heading: "Confirm your email",
      body: "One click and you're in. Confirming also lets you reset your password and connect Google with this address.",
      action: "Confirm my email",
      url,
      after: "If you didn't sign up for Reelm, ignore this email and nothing happens.",
    }),
  });

/** Sign-up looks the same for new and taken emails; this tells the owner. */
export const sendExisting = (env: CloudflareBindings, to: string, url: string) =>
  sendMail(env, {
    to,
    subject: "You already have a Reelm account",
    ...letter({
      preview: "Sign in instead. Your archive is where you left it.",
      heading: "You already have an account",
      body: "Someone tried to create a Reelm account with this address, but it already has one. Sign in with Google or your password. If you've forgotten the password, you can reset it from the sign-in page.",
      action: "Sign in to Reelm",
      url,
      after: "If this wasn't you, ignore this email. Nothing has changed.",
    }),
  });
