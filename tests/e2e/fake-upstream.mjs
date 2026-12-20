// Fake Resend and TMDB for the end-to-end tests (see RESEND_URL, TMDB_URL in .env.e2e).
//
//   POST /emails          Resend; kept in memory
//   GET  /__mails?to=…    what the tests read back
//   GET  /3/…             TMDB, from the API tests' fixtures
import { readFileSync } from "node:fs";
import { createServer } from "node:http";

const PORT = Number(process.env.FAKE_PORT ?? 8790);
const fixture = (name) =>
  JSON.parse(
    readFileSync(new URL(`../../apps/api/test/fixtures/${name}.json`, import.meta.url), "utf8"),
  );

const tmdb = {
  "/search/multi": fixture("search-multi"),
  "/movie/550": fixture("movie-550"),
  "/tv/1399": fixture("tv-1399"),
};
const seasons = fixture("tv-1399-seasons");
/** @type {{ to: string; subject: string; text: string; html: string }[]} */
const mails = [];

const send = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === "POST" && url.pathname === "/emails") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const mail = JSON.parse(raw);
    mails.push({ ...mail, to: String(mail.to).toLowerCase() });
    return send(res, 200, { id: `mail_${mails.length}` });
  }

  if (url.pathname === "/__mails") {
    const to = url.searchParams.get("to")?.toLowerCase();
    return send(
      res,
      200,
      mails.filter((m) => !to || m.to === to),
    );
  }

  if (url.pathname.startsWith("/3/")) {
    const path = url.pathname.slice(2);
    if (path in tmdb) return send(res, 200, tmdb[path]);
    const season = path.match(/^\/tv\/1399\/season\/(\d+)$/);
    if (season) return send(res, 200, seasons[season[1]] ?? { episodes: [] });
    // Browse endpoints return empty lists so pages still render. Unknown titles are a 404.
    if (/^\/(movie|tv)\/\d+$/.test(path)) return send(res, 404, { status_message: "not found" });
    return send(res, 200, { page: 1, results: [], total_pages: 0, total_results: 0 });
  }

  send(res, 404, { error: `fake upstream has no ${req.method} ${url.pathname}` });
}).listen(PORT, () => console.log(`fake upstream on :${PORT}`));
