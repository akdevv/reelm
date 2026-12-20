import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { callerFor } from "@/mcp/call";
import { registerTools } from "@/mcp/tools";

/**
 * From the OAuth provider after it checks the token. `token` is the client's session; it never leaves the Worker.
 */
interface Props {
  userId: string;
  handle: string;
  token: string;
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

/** A new stateless server per request: isolates don't reliably survive between requests. */
export default {
  async fetch(request: Request, env: CloudflareBindings, ctx: ExecutionContext) {
    // The provider puts the grant on the context; ExecutionContext's type doesn't know about it.
    const props = (ctx as ExecutionContext & { props?: Props }).props;
    if (!props?.token) return Response.json({ error: "unauthorised" }, { status: 401 });

    // Clients show these icons in their connector list. Origin comes from the request so dev serves its own.
    const origin = new URL(request.url).origin;
    const server = new McpServer(
      {
        name: "reelm",
        title: "reelm",
        version: "1.0.0",
        description: "A personal film and TV archive.",
        websiteUrl: origin,
        // PNG first: clients want a square, and not all render SVG.
        icons: [
          { src: `${origin}/icon.png`, mimeType: "image/png", sizes: ["512x512"] },
          { src: `${origin}/icon.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
        ],
      },
      { instructions: INSTRUCTIONS },
    );
    registerTools(server, callerFor(origin, props.token, env, ctx));

    const transport = new WebStandardStreamableHTTPServerTransport({
      // Stateless: any isolate can serve any call.
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    await server.connect(transport);
    return transport.handleRequest(request);
  },
};
