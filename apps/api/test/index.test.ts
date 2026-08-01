import { expect, it } from "vitest";

import { api, json } from "./helpers";

it("answers the health check against a real query", async () => {
  const res = await api("/health");
  expect(res.status).toBe(200);
  expect(await json(res)).toEqual({ status: "ok" });
});

it("names itself at the root", async () => {
  expect((await json(await api("/"))).name).toBe("reelm");
});

it("404s an unknown api route rather than falling through", async () => {
  expect((await api("/api/nope")).status).toBe(404);
});
