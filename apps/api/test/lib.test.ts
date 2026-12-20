import { describe, expect, it, vi } from "vitest";
import { parseCsv } from "@reelm/shared";

import { chunked } from "@/lib/chunk";
import { toCsv } from "@/lib/csv";
import { seenBySeason, watchedMinutes } from "@/lib/minutes";

describe("csv", () => {
  it("round-trips values that would break a naive split", () => {
    const csv = toCsv(
      ["title", "tags", "note"],
      [{ title: "Good, Bad and Ugly", tags: ["a", "b"], note: 'He said "hi"' }],
    );
    expect(parseCsv(csv)).toEqual([
      { title: "Good, Bad and Ugly", tags: "a|b", note: 'He said "hi"' },
    ]);
  });

  it("quotes only the cells that need it", () => {
    expect(toCsv(["a", "b"], [{ a: "plain", b: "with,comma" }])).toBe('a,b\nplain,"with,comma"');
  });

  it("renders null and undefined as empty, not as the words", () => {
    expect(toCsv(["a", "b"], [{ a: null, b: undefined }])).toBe("a,b\n,");
  });

  it("handles CRLF", () => {
    expect(parseCsv("a,b\r\n1,2\r\n")).toEqual([{ a: "1", b: "2" }]);
  });

  it("keeps newlines inside quoted fields", () => {
    expect(parseCsv('a\n"line\nbreak"')).toEqual([{ a: "line\nbreak" }]);
  });

  it("drops blank trailing lines", () => {
    expect(parseCsv("a,b\n1,2\n\n")).toEqual([{ a: "1", b: "2" }]);
  });

  it("returns nothing for empty input or a header alone", () => {
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv("a,b")).toEqual([]);
  });

  it("fills missing trailing columns rather than dropping the row", () => {
    expect(parseCsv("a,b,c\n1,2")).toEqual([{ a: "1", b: "2", c: "" }]);
  });
});

describe("chunked", () => {
  it("keeps each batch inside D1's 100-variable cap", () => {
    for (const columns of [2, 3, 4, 7]) {
      const batches = chunked(
        Array.from({ length: 500 }, (_, i) => i),
        columns,
      );
      expect(batches.flat()).toHaveLength(500);
      for (const b of batches) expect(b.length * columns).toBeLessThanOrEqual(100);
    }
  });

  it("produces no batches for no rows, so an insert is skipped entirely", () => {
    expect(chunked([], 4)).toEqual([]);
  });

  it("never returns an empty batch even if a row needs more than 100 variables", () => {
    expect(chunked([1, 2], 200)).toEqual([[1], [2]]);
  });
});

describe("watchedMinutes", () => {
  const film = { type: "film", status: "watched", runtime: 137 } as const;
  const show = { type: "show", status: "watched", runtime: 57 } as const;
  const seasons = [
    { season: 1, episodes: 10, minutes: 567 },
    { season: 2, episodes: 10, minutes: 549 },
  ];

  it("counts a watched film as its runtime", () => {
    expect(watchedMinutes(film, [], new Map())).toBe(137);
  });

  it("counts an unwatched film as nothing", () => {
    expect(watchedMinutes({ ...film, status: "watchlist" }, [], new Map())).toBe(0);
  });

  it("treats a film with no runtime as zero rather than NaN", () => {
    expect(watchedMinutes({ ...film, runtime: null }, [], new Map())).toBe(0);
  });

  it("counts a full season at its real length", () => {
    expect(watchedMinutes(show, seasons, new Map([[1, 10]]))).toBe(567);
  });

  it("counts a part-watched season pro rata", () => {
    expect(watchedMinutes(show, seasons, new Map([[1, 5]]))).toBe(284);
  });

  it("caps at the season length when more episodes are logged than exist", () => {
    expect(watchedMinutes(show, seasons, new Map([[1, 99]]))).toBe(567);
  });

  it("falls back to per-episode runtime when a season has no length", () => {
    expect(
      watchedMinutes(show, [{ season: 1, episodes: 10, minutes: null }], new Map([[1, 4]])),
    ).toBe(228);
  });

  it("still counts episodes logged against a season TMDB never mentioned", () => {
    expect(watchedMinutes(show, seasons, new Map([[7, 3]]))).toBe(171);
  });

  it("counts a manual show with no metadata at all", () => {
    expect(watchedMinutes(show, [], new Map([[1, 2]]))).toBe(114);
  });

  it("ignores seasons with nothing logged", () => {
    expect(watchedMinutes(show, seasons, new Map([[2, 10]]))).toBe(549);
  });

  // Known-good totals, kept as regression checks.
  it("totals Game of Thrones watched whole", () => {
    const got = [567, 549, 561, 552, 564, 564, 440, 435];
    const rows = got.map((minutes, i) => ({
      season: i + 1,
      episodes: [10, 10, 10, 10, 10, 10, 7, 6][i],
      minutes,
    }));
    const seen = new Map(rows.map((r) => [r.season, r.episodes]));
    expect(watchedMinutes(show, rows, seen)).toBe(4232);
  });

  it("totals The Boys with only season 1 watched", () => {
    const rows = [
      { season: 1, episodes: 8, minutes: 474 },
      { season: 2, episodes: 8, minutes: 486 },
      { season: 3, episodes: 8, minutes: 490 },
    ];
    expect(watchedMinutes(show, rows, new Map([[1, 8]]))).toBe(474);
  });
});

describe("seenBySeason", () => {
  it("counts a rewatch as one episode, not two", () => {
    const seen = seenBySeason([
      { season: 1, episode: 1 },
      { season: 1, episode: 1 },
      { season: 1, episode: 2 },
      { season: 2, episode: 1 },
    ]);
    expect([...seen]).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });

  it("keeps a film's null season separate from season 0", () => {
    const seen = seenBySeason([
      { season: null, episode: null },
      { season: 0, episode: 1 },
    ]);
    expect(seen.get(null)).toBe(1);
    expect(seen.get(0)).toBe(1);
  });
});

describe("fetchTmdb retries", () => {
  it("tries a 429 once more, and gives up on a 404 straight away", async () => {
    const { fetchTmdb } = await import("@/lib/tmdb");
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        calls++;
        if (String(input).includes("/gone")) return new Response("no", { status: 404 });
        return calls === 1
          ? new Response("slow down", { status: 429, headers: { "retry-after": "0" } })
          : Response.json({ ok: true });
      }),
    );
    expect(await fetchTmdb("k", "/busy?")).toEqual({ ok: true });
    expect(calls).toBe(2);

    calls = 0;
    expect(await fetchTmdb("k", "/gone?")).toBeNull();
    expect(calls).toBe(1);
  });
});
