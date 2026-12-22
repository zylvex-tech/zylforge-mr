import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
const logos = [
  "zylforge-logo-full-dark.svg",
  "zylforge-logo-full-light.svg",
  "zylforge-logo-monochrome.svg",
  "zylforge-mark-compact.svg",
];
// Public media is opt-in. Imported JPEGs are not part of the release candidate.
export default defineConfig({
  plugins: [
    react(),
    {
      name: "local-review-assets",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = (req.url || "")
            .split("?")[0]
            .replace("/media/brand/", "");
          if (logos.includes(name)) {
            res.setHeader("Content-Type", "image/svg+xml");
            res.end(readFileSync(resolve("public/media/brand", name)));
            return;
          }
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          const path = (req.url || "/").split("?")[0];
          if (
            path.startsWith("/") &&
            !path.includes("..") &&
            !existsSync(resolve("dist", "." + path))
          ) {
            res.statusCode = 404;
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(readFileSync(resolve("dist/404/index.html")));
            return;
          }
          next();
        });
      },
    },
  ],
  // Serve reviewed media during local development. Production media remains
  // governed by prerender.mjs's explicit copy list below.
  publicDir: "public",
  // `scripts/clean-dist.mjs` clears the output first, so Vite must not repeat it
  // with a single recursive delete (which some filesystem guards reject).
  build: {
    target: "es2020",
    sourcemap: false,
    emptyOutDir: false,
    copyPublicDir: false,
    outDir: process.env.ZF_OUTPUT_DIR || "dist",
  },
});
