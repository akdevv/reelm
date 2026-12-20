import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Mirrors "@/*" in tsconfig.app.json: tsc checks the alias, Vite resolves it.
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    proxy: {
      // The e2e run uses its own wrangler on another port, beside a dev server.
      "/api": `http://localhost:${process.env.API_PORT ?? 8787}`,
    },
  },
});
