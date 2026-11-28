import { describe, expect, it } from "vitest";

import { anon, reset } from "./helpers";

describe("rate limits", () => {
  it("turns away the eleventh sign-up from one address inside a minute", async () => {
    await reset();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await anon("/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json", "cf-connecting-ip": "198.51.100.9" },
        body: JSON.stringify({ email: `burst${i}@b.co`, password: "long enough" }),
      });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 10).every((s) => s === 201)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
