#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { registerTools } from "@/tools";

const server = new McpServer(
  { name: "reelm", version: "1.0.0" },
  {
    instructions: [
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
    ].join("\n"),
  },
);

registerTools(server);

// stdout is the JSON-RPC channel. Anything logged there corrupts the protocol.
await server.connect(new StdioServerTransport());
