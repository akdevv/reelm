import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { callerFor } from "@/mcp/call";
import { registerTools } from "@/mcp/tools";

/**
 * What the OAuth provider hands us once it has checked the token. `sid` is the session
 * minted when this client was approved; it never leaves the Worker.
 */
export interface Props {
  userId: number;
  handle: string;
  sid: string;
}

const INSTRUCTIONS = [
  "reelm is one person's film and TV archive. A title is filed once as an item with a",
  "status (watchlist, watching, watched, dropped), an optional 1-10 score and thumb, a",
  "note and tags. Watching is logged separately: one row per film or per episode, so a",
  "rewatch is another row rather than an edit.",
  "",
  "Reads may name a friend's archive with `user`; writes always land on the signed-in",
  "account. Ids are per-account — `tmdbKey` is what identifies a title across people, and",
  "search_tmdb is where one comes from.",
  "",
  "Nothing here has an undo. Ask before deleting.",
].join("\n");

/**
 * One server per request, with no session id.
 *
 * Stateless is the right shape on Workers: an isolate is not guaranteed to survive
 * between requests, so a server held in module scope would be a cache that sometimes
 * exists. Building one costs a few object allocations, and every request already carries
 * the grant it needs.
 */
export default {
  async fetch(request: Request, env: CloudflareBindings, ctx: ExecutionContext) {
    // The provider decrypts the grant onto the context before handing over. Typed here
    // because the platform's own ExecutionContext knows nothing about it.
    const props = (ctx as ExecutionContext & { props?: Props }).props;
    if (!props?.sid) return Response.json({ error: "unauthorised" }, { status: 401 });

    // A client draws this in its connector list. Without `icons` it falls back to the
    // first letter of the name, which is why reelm showed as a bare "R". The origin
    // comes off the request so a dev server advertises its own art, not production's.
    const origin = new URL(request.url).origin;
    const server = new McpServer(
      {
        name: "reelm",
        title: "reelm",
        version: "1.0.0",
        description: "A personal film and TV archive.",
        websiteUrl: origin,
        // PNG first: the square cut of the mark, because a client drawing an avatar
        // wants a square and SVG is not rendered everywhere. favicon.svg is the wide
        // ticket and was being dropped on both counts.
        icons: [
          { src: `${origin}/icon.png`, mimeType: "image/png", sizes: ["512x512"] },
          { src: `${origin}/icon.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
        ],
      },
      { instructions: INSTRUCTIONS },
    );
    registerTools(server, callerFor(origin, props.sid, env, ctx));

    const transport = new WebStandardStreamableHTTPServerTransport({
      // No session id and a plain JSON answer: every request stands alone, which is what
      // lets any isolate serve any call.
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    await server.connect(transport);
    return transport.handleRequest(request);
  },
};
