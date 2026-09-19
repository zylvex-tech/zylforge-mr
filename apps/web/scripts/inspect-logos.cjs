const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { chromium } = require("playwright");
// Refuse to replace the owner-approved byte baseline with altered artwork.
require("node:child_process").execFileSync(
  process.execPath,
  ["scripts/check-media.mjs"],
  { stdio: "inherit" },
);
const root = process.cwd();
const dir = path.join(root, "public/media/brand");
const out = path.resolve(root, "../../docs/website/evidence");
const files = [
  "zylforge-logo-full-dark.svg",
  "zylforge-logo-full-light.svg",
  "zylforge-logo-monochrome.svg",
  "zylforge-mark-compact.svg",
];
const hash = (p) =>
  crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const manifest = files.map((file) => {
  const src = fs.readFileSync(path.join(dir, file), "utf8");
  if (
    /<(script|foreignObject|image|iframe|object|embed)\b|\bon\w+\s*=|<!DOCTYPE|<!ENTITY|(?:href|src)\s*=\s*["'](?!#)|data:|javascript:|<metadata/i.test(
      src,
    )
  )
    throw Error("Unsafe SVG: " + file);
  for (const x of src.matchAll(/url\((.*?)\)/g))
    if (!x[1].startsWith("#")) throw Error("External reference");
  return {
    file,
    path: "apps/web/public/media/brand/" + file,
    sha256: hash(path.join(dir, file)),
    viewBox: src.match(/viewBox="([^"]+)"/)[1],
    accessibleName: src.match(/aria-label="([^"]+)"/)[1],
    hasLiveText: /<text/.test(src),
    hasNativeGradients: /<linearGradient/.test(src),
  };
});
const jpeg = [];
function walk(d) {
  for (const x of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, x.name);
    if (x.isDirectory()) walk(p);
    else if (/\.jpe?g$/i.test(x.name))
      jpeg.push({
        path: path.relative(root, p).replaceAll("\\", "/"),
        sha256: hash(p),
      });
  }
}
walk(path.join(root, "public/media"));
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1000, height: 650 },
  });
  const font = (pkg, file) =>
    fs
      .readFileSync(
        path.join(root, "node_modules/@fontsource", pkg, "files", file),
      )
      .toString("base64");
  const css = `@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font("inter", "inter-latin-900-normal.woff2")});font-weight:900}@font-face{font-family:'JetBrains Mono';src:url(data:font/woff2;base64,${font("jetbrains-mono", "jetbrains-mono-latin-600-normal.woff2")});font-weight:600}body{margin:24px;background:#ddd;font:16px Arial}section{padding:18px;margin:16px 0}svg{width:380px;height:64px;display:block}.dark{background:#09090b;color:white}.light{background:white;color:black}`;
  await page.setContent(
    "<style>" +
      css +
      "</style><h1>Internal provisional SVG review — unchanged sources</h1>" +
      files
        .map(
          (f, i) =>
            '<section class="' +
            (i === 1 ? "light" : "dark") +
            '"><p>' +
            f +
            "</p>" +
            fs.readFileSync(path.join(dir, f), "utf8") +
            "</section>",
        )
        .join(""),
  );
  await page.evaluate(() => document.fonts.ready);
  const render = await page.locator("svg").evaluateAll((xs) =>
    xs.map((svg) => ({
      viewBox: svg.getAttribute("viewBox"),
      width: svg.getBoundingClientRect().width,
      height: svg.getBoundingClientRect().height,
      textFits: [...svg.querySelectorAll("text")].every((t) => {
        const b = t.getBBox();
        return (
          b.x >= 0 &&
          b.x + b.width <= svg.viewBox.baseVal.width &&
          b.y + b.height <= svg.viewBox.baseVal.height
        );
      }),
    })),
  );
  if (render.some((r) => !r.textFits)) throw Error("SVG text outside viewBox");
  await page.screenshot({
    path: path.join(out, "provisional-logo-review.png"),
    fullPage: true,
  });
  fs.writeFileSync(
    path.join(out, "provisional-logo-inspection.json"),
    JSON.stringify(
      {
        date: "2026-09-17",
        files: manifest,
        render,
        jpegBaseline: jpeg,
        notes: [
          "Sources unchanged; native gradients preserved, none added.",
          "Full wordmarks require original Inter 900 and JetBrains Mono 600.",
          "Monochrome source resolves currentColor; black-on-light makes black Z indistinguishable. Dark-ground white-context render reviewed only; no source recoloring.",
          "No raster payload, external resource reference, active element, event handler, DTD/entity or metadata element found.",
        ],
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    JSON.stringify({
      svgCount: manifest.length,
      jpegCount: jpeg.length,
      render,
    }),
  );
  await browser.close();
})();
