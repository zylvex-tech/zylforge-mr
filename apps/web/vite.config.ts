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
          const path = (req.url || "").split("?")[0];
          if (path.startsWith("/media/screenshots/")) {
            const shot = path.replace("/media/screenshots/", "");
            if (/^[A-Za-z0-9._-]+\.png$/.test(shot)) {
              res.setHeader("Content-Type", "image/png");
              res.end(readFileSync(resolve("public/media/screenshots", shot)));
              return;
            }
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
  publicDir: false,
  build: { target: "es2020", sourcemap: false },
});
