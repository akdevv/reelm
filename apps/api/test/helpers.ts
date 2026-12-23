import { SELF, env } from "cloudflare:test";
import { vi } from "vitest";

import movie550 from "./fixtures/movie-550.json";
import searchMulti from "./fixtures/search-multi.json";
import tv1399Seasons from "./fixtures/tv-1399-seasons.json";
import tv1399 from "./fixtures/tv-1399.json";

export const fixtures = { movie550, tv1399, tv1399Seasons, searchMulti };

/** The session token `seed` creates, so every `api()` call is signed in. */
export const SESSION = "test-session";

/** Signed in with a bearer token, like an MCP call. auth.test.ts covers cookies. */
export const api = (path: string, init?: RequestInit) =>
  SELF.fetch(`http://test${path}`, {
    ...init,
    headers: { authorization: `Bearer ${SESSION}`, ...init?.headers },
  });

export const anon = (path: string, init?: RequestInit) => SELF.fetch(`http://test${path}`, init);

export async function json<T = any>(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(`expected JSON, got ${res.status}: ${text.slice(0, 300)}`);
  }
}

export const get = async <T = any>(path: string) => json<T>(await api(path));

export const post = async <T = any>(
  path: string,
  body: unknown,
  contentType = "application/json",
) =>
  json<T>(
    await api(path, {
      method: "POST",
      headers: { "content-type": contentType },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

export const idOf = async (title: string) => {
  const { results } = await env.DB.prepare("select id from item where title = ?")
    .bind(title)
    .all<{ id: number }>();
  if (!results.length) throw new Error(`no seeded item titled "${title}"`);
  return results[0].id;
};

interface SeedItem {
  title: string;
  type?: "film" | "show";
  tmdbKey?: string | null;
  year?: number | null;
  status?: string;
  liked?: boolean | null;
  score?: number | null;
  note?: string | null;
  addedAt?: string;
  tags?: string[];
  /** [season, episode] pairs. A film uses [null, null]. */
  watches?: [number | null, number | null][];
}

interface SeedMeta {
  tmdbKey: string;
  title?: string;
  runtime?: number | null;
  seasons?: number | null;
  episodes?: number | null;
  posterPath?: string | null;
  overview?: string | null;
  genres?: string[];
  /** [season, episodes, minutes] */
  seasonRows?: [number, number, number | null][];
}

/** Tests share storage and nothing rolls back, so this clears it. The signed-in user is kept. */
export const reset = async () => {
  await env.DB.batch(
    // Children first: they reference user.
    [
      "import_chunk",
      "import_job",
      "tmdb_budget",
      "watch",
      "item_tag",
      "item",
      "list_entry",
      "list",
      "friendship",
      "session",
      "account",
      "verification",
      "rate_limit",
      "user",
      "meta_season",
      "meta_genre",
      "meta_keyword",
      "meta",
    ].map((t) => env.DB.prepare(`delete from ${t}`)),
  );
  return addUser();
};

/** Adds a user with a live session. Returns the user id. */
export async function addUser(handle = "tester", token = SESSION) {
  // Unique per reset: OAuth grants in KV aren't cleared.
  const id = `user-${handle}-${crypto.randomUUID()}`;
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      "insert into user (id, name, email, email_verified, handle, created_at, updated_at) values (?, ?, ?, 1, ?, ?, ?)",
    ).bind(id, handle, `${handle}@reelm.test`, handle, now, now),
    env.DB.prepare(
      "insert into session (id, token, user_id, expires_at, created_at, updated_at) values (?, ?, ?, ?, ?, ?)",
    ).bind(`session-${token}`, token, id, Date.parse("2099-01-01"), now, now),
  ]);
  return id;
}

/** Resets, creates the signed-in user and inserts items straight into D1 (POST would need TMDB). */
export async function seed(items: SeedItem[], metas: SeedMeta[] = []) {
  const userId = await reset();
  const stmts: D1PreparedStatement[] = [];

  for (const m of metas) {
    stmts.push(
      env.DB.prepare(
        `insert into meta (tmdb_key, title, overview, poster_path, runtime, seasons, episodes, refreshed_at)
         values (?, ?, ?, ?, ?, ?, ?, '2026-01-01T00:00:00.000Z')`,
      ).bind(
        m.tmdbKey,
        m.title ?? m.tmdbKey,
        m.overview ?? null,
        m.posterPath ?? null,
        m.runtime ?? null,
        m.seasons ?? null,
        m.episodes ?? null,
      ),
    );
    for (const g of m.genres ?? []) {
      stmts.push(
        env.DB.prepare("insert into meta_genre (tmdb_key, genre) values (?, ?)").bind(m.tmdbKey, g),
      );
    }
    for (const [season, episodes, minutes] of m.seasonRows ?? []) {
      stmts.push(
        env.DB.prepare(
          "insert into meta_season (tmdb_key, season, episodes, minutes) values (?, ?, ?, ?)",
        ).bind(m.tmdbKey, season, episodes, minutes),
      );
    }
  }
  if (stmts.length) await env.DB.batch(stmts);

  let stamp = 0;
  for (const i of items) {
    const { results } = await env.DB.prepare(
      `insert into item (user_id, tmdb_key, type, title, year, status, liked, score, note, added_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) returning id`,
    )
      .bind(
        userId,
        i.tmdbKey ?? null,
        i.type ?? "film",
        i.title,
        i.year ?? null,
        i.status ?? "watched",
        i.liked === undefined ? null : i.liked === null ? null : i.liked ? 1 : 0,
        i.score ?? null,
        i.note ?? null,
        // In array order, so "recently added" is the array reversed.
        i.addedAt ?? `2026-01-${String(++stamp).padStart(2, "0")}T00:00:00.000Z`,
        "2026-01-01T00:00:00.000Z",
      )
      .all<{ id: number }>();

    const id = results[0].id;
    const rows: D1PreparedStatement[] = [];
    for (const tag of i.tags ?? []) {
      rows.push(env.DB.prepare("insert into item_tag (item_id, tag) values (?, ?)").bind(id, tag));
    }
    for (const [season, episode] of i.watches ?? []) {
      rows.push(
        env.DB.prepare("insert into watch (item_id, season, episode) values (?, ?, ?)").bind(
          id,
          season,
          episode,
        ),
      );
    }
    if (rows.length) await env.DB.batch(rows);
  }

  return userId;
}

/** Items owned by another user, for ownership tests. */
export async function addItems(userId: string, rows: SeedItem[]) {
  for (const i of rows) {
    await env.DB.prepare(
      `insert into item (user_id, tmdb_key, type, title, year, status, score, added_at, updated_at)
       values (?, ?, ?, ?, ?, ?, ?, '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z')`,
    )
      .bind(
        userId,
        i.tmdbKey ?? null,
        i.type ?? "film",
        i.title,
        i.year ?? null,
        i.status ?? "watched",
        i.score ?? null,
      )
      .run();
  }
}

/** Serves TMDB calls from fixtures. Unmapped URLs throw. */
export function stubTmdb(overrides: Record<string, unknown> = {}) {
  const routes: Record<string, unknown> = {
    "/movie/550": fixtures.movie550,
    "/tv/1399": fixtures.tv1399,
    "/search/multi": fixtures.searchMulti,
    ...overrides,
  };

  const calls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      const path = url.pathname.replace("/3", "");
      calls.push(path);

      const season = path.match(/^\/tv\/1399\/season\/(\d+)$/);
      if (season && !(path in routes)) {
        const data = (fixtures.tv1399Seasons as Record<string, unknown>)[season[1]];
        return Response.json(data ?? { episodes: [] });
      }

      if (path in routes) {
        const body = routes[path];
        if (typeof body === "function") return body() as Response;
        if (body === null) return new Response("nope", { status: 404 });
        // TMDB folds `append_to_response=season/1` into the show itself.
        const seasons = (url.searchParams.get("append_to_response") ?? "")
          .split(",")
          .filter((part) => part.startsWith("season/"))
          .flatMap((part) => {
            const data =
              routes[`${path}/${part}`] ??
              (path === "/tv/1399" &&
                (fixtures.tv1399Seasons as Record<string, unknown>)[part.slice(7)]);
            return data ? [[part, data]] : [];
          });
        return Response.json({ ...(body as object), ...Object.fromEntries(seasons) });
      }
      throw new Error(`unstubbed TMDB call: ${path}`);
    }),
  );

  return { calls };
}
