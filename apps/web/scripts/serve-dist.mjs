/**
 * Minimal static file server for local review of the prerendered `dist/`.
 *
 * Directory-style URLs resolve to `<dir>/index.html`, and unknown paths fall
 * back to `404.html` so the missing-page route can be reviewed with a real 404.
 *
 * Range requests are supported because the ambient layer seeks into the loop
 * to keep the environment continuous across page loads; without byte-range
 * support a browser cannot seek an MP4 and some will refuse to play at all.
 *
 * Usage: node scripts/serve-dist.mjs [port]
 */
import { createServer } from "node:http";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const PORT = Number(process.argv[2] || 4174);
const ROOT = process.env.ZF_OUTPUT_DIR || "dist";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function resolveTarget(urlPath) {
  // Strip the query/hash and block traversal outside ROOT.
  const clean = normalize(decodeURIComponent(urlPath.split("?")[0])).replace(
    /^(\.\.[/\\])+/,
    "",
  );
  const full = join(ROOT, clean);
  if (!full.startsWith(ROOT)) return null;
  if (existsSync(full) && statSync(full).isFile()) return full;
  const indexed = join(full, "index.html");
  if (existsSync(indexed)) return indexed;
  return null;
}

/** Parse a single `bytes=start-end` range against a known file size. */
function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
  if (!match) return null;
  const [, rawStart, rawEnd] = match;
  let start;
  let end;
  if (rawStart === "") {
    if (rawEnd === "") return null;
    // Suffix range: the last N bytes.
    const suffix = Number(rawEnd);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd === "" ? size - 1 : Number(rawEnd);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (start > end || start >= size) return null;
  return { start, end: Math.min(end, size - 1) };
}

createServer((req, res) => {
  const target = resolveTarget(req.url || "/");
  if (!target) {
    const notFound = join(ROOT, "404.html");
    res.writeHead(404, {
      "content-type": TYPES[".html"],
      "cache-control": "no-store",
    });
    res.end(existsSync(notFound) ? readFileSync(notFound) : "Not found");
    return;
  }

  const type = TYPES[extname(target)] || "application/octet-stream";
  const size = statSync(target).size;
  const range = parseRange(req.headers.range, size);

  if (range) {
    res.writeHead(206, {
      "content-type": type,
      "content-length": range.end - range.start + 1,
      "content-range": `bytes ${range.start}-${range.end}/${size}`,
      "accept-ranges": "bytes",
      "cache-control": "no-store",
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    createReadStream(target, { start: range.start, end: range.end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "content-type": type,
    "content-length": size,
    "accept-ranges": "bytes",
    "cache-control": "no-store",
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  createReadStream(target).pipe(res);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`Serving ${ROOT}/ at http://127.0.0.1:${PORT}`);
});
