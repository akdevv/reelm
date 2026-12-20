import { describe, expect, it } from "vitest";

import { anon, json, reset } from "./helpers";

describe("rate limits", () => {
  /**
   * Better Auth allows three sign-ups a minute. Cloudflare's limiter in front also counts the rejected ones.
   */
  it("stops sign-ups at Better Auth's limit, then at Cloudflare's", async () => {
    await reset();
    const answers: { status: number; error?: string }[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await anon("/api/auth/sign-up/email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://test",
          "cf-connecting-ip": "198.51.100.9",
        },
        body: JSON.stringify({ email: `burst${i}@b.co`, password: "long enough", name: "" }),
      });
      answers.push({ status: res.status, error: (await json(res))?.error });
    }
    expect(answers.slice(0, 3).map((a) => a.status)).toEqual([200, 200, 200]);
    expect(answers.slice(3, 10).every((a) => a.status === 429)).toBe(true);
    expect(answers[10]).toEqual({ status: 429, error: "Too many requests. Give it a minute." });
  });
});
