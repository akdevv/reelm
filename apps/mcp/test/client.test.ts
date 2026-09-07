import { afterEach, expect, test, vi } from "vitest";

import { api, qs } from "@/client";

afterEach(() => vi.unstubAllGlobals());

test("qs drops absent filters and keeps falsy-but-real ones", () => {
  expect(qs({ status: "watched", type: undefined, page: 2 })).toBe("?status=watched&page=2");
  expect(qs({ q: "", user: null })).toBe("");
  expect(qs({ season: 0 })).toBe("?season=0");
});

test("api surfaces the API's own error message", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ error: "invalid status" }, { status: 400 }));
  await expect(api("/api/items")).rejects.toThrow("invalid status");
});

test("api points a 401 at the env var that fixes it", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ error: "sign in required" }, { status: 401 }));
  await expect(api("/api/items")).rejects.toThrow("REELM_SESSION");
});
