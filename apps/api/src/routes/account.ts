import { Hono } from "hono";

import { authFor, type App } from "@/lib/session";

/**
 * Adds a password to an account made with Google. Changing a password uses Better Auth's /change-password.
 */
const app = new Hono<App>();

app.post("/password", async (c) => {
  const input = (await c.req.json().catch(() => null)) as { password?: unknown } | null;
  if (typeof input?.password !== "string") return c.json({ error: "Enter a password." }, 400);

  try {
    await authFor(c).api.setPassword({
      body: { newPassword: input.password },
      headers: c.req.raw.headers,
    });
  } catch (error) {
    const message = (error as { body?: { message?: string } }).body?.message;
    return c.json({ error: message ?? "Couldn't set the password." }, 400);
  }
  return c.json({ ok: true });
});

export default app;
