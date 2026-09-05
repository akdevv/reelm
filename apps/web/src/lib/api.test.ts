import { afterEach, expect, test, vi } from "vitest";

import { api, ApiRequestError, posterUrl } from "./api";

const stub = (body: unknown, status = 200) => {
  const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
    async () => new Response(JSON.stringify(body), { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => vi.unstubAllGlobals());

test("drops unset filters from the query string", async () => {
  const fetchMock = stub({ items: [] });

  await api.items.list({ page: 2, status: "watched", type: "", q: undefined, tag: "" });

  expect(fetchMock.mock.calls[0][0]).toBe("/api/items?page=2&status=watched");
});

test("sends a json body with a content-type", async () => {
  const fetchMock = stub({ id: 1 });

  await api.items.update(1, { score: 9 });

  const init = fetchMock.mock.calls[0][1];
  expect(init?.method).toBe("PATCH");
  expect(init?.body).toBe('{"score":9}');
  expect(init?.headers).toMatchObject({ "content-type": "application/json" });
});

test("surfaces the api's own error message", async () => {
  stub({ error: "not found" }, 404);

  await expect(api.items.get(999)).rejects.toMatchObject({
    message: "not found",
    status: 404,
  });
});

test("falls back to the status when the body isn't an api error", async () => {
  vi.stubGlobal("fetch", async () => new Response("<html>502</html>", { status: 502 }));

  await expect(api.stats()).rejects.toMatchObject({ message: "request failed (502)", status: 502 });
});

test("reports a dead network as status 0", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("Failed to fetch");
  });

  await expect(api.items.list()).rejects.toBeInstanceOf(ApiRequestError);
  await expect(api.items.list()).rejects.toMatchObject({ status: 0 });
});

test("builds poster urls, and passes null through", () => {
  expect(posterUrl("/abc.jpg")).toBe("https://image.tmdb.org/t/p/w342/abc.jpg");
  expect(posterUrl(null)).toBe(null);
});

test("addresses a friendship by handle, and escapes one that needs it", async () => {
  const fetchMock = stub({ state: "outgoing" });

  await api.friends.add("ada/../root");

  expect(fetchMock.mock.calls[0][0]).toBe("/api/friends/ada%2F..%2Froot");
  expect(fetchMock.mock.calls[0][1]?.method).toBe("POST");
});

test("answers a request with the status in the body", async () => {
  const fetchMock = stub({ state: "friends" });

  await api.friends.respond("ada", "accepted");

  const init = fetchMock.mock.calls[0][1];
  expect(init?.method).toBe("PATCH");
  expect(init?.body).toBe('{"status":"accepted"}');
});

test("names whose archive a read is for", async () => {
  const fetchMock = stub({ items: [] });

  await api.items.list({ status: "watched", user: "ada" });
  await api.items.get(7, undefined, "ada");
  await api.stats("all", undefined, "ada");
  await api.items.tags(undefined, "ada");

  expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
    "/api/items?status=watched&user=ada",
    "/api/items/7?user=ada",
    "/api/stats?status=all&user=ada",
    "/api/items/tags?user=ada",
  ]);
});

test("reads your own archive when no owner is named", async () => {
  const fetchMock = stub({ items: [] });

  await api.items.list({ status: "watched" });
  await api.items.get(7);

  expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
    "/api/items?status=watched",
    "/api/items/7",
  ]);
});
