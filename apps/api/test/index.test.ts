import { expect, it } from "vitest";

import { anon, api, json, reset } from "./helpers";

it("answers the health check against a real query", async () => {
  const res = await api("/health");
  expect(res.status).toBe(200);
  expect(await json(res)).toEqual({ status: "ok" });
});

it("names itself at the root", async () => {
  expect((await json(await api("/"))).name).toBe("reelm");
});

it("404s an unknown api route rather than falling through", async () => {
  await reset();
  expect((await api("/api/nope")).status).toBe(404);
});

/** Signed out, an unknown route is refused before it is looked up — no probing for
    which endpoints exist. */
it("401s the api when signed out, whatever the path", async () => {
  expect((await anon("/api/nope")).status).toBe(401);
  expect((await anon("/api/items")).status).toBe(401);
  expect((await anon("/health")).status).toBe(200);
});
