import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  existsSync,
} from "node:fs";
import { dirname } from "node:path";
const OUTPUT_DIR = process.env.ZF_OUTPUT_DIR || "dist";
const SSR_DIR = process.env.ZF_SSR_DIR || "dist-ssr";
const { render, pages, mediaManifest, routePayload, serializePayload } =
  await import(`../${SSR_DIR}/entry-server.js`);
// Vite's root document is the input template. Once the home route is rendered
// it occupies `index.html`, so retain the original template to make a retry
// after a transient ledger-write failure safe and deterministic.
const templatePath = `${OUTPUT_DIR}/.prerender-template.html`;
const rootDocument = readFileSync(`${OUTPUT_DIR}/index.html`, "utf8");
const template = rootDocument.includes("<!--app-html-->")
  ? rootDocument
  : existsSync(templatePath)
    ? readFileSync(templatePath, "utf8")
    : (() => {
        throw new Error(
          `Cannot rerun prerender: ${templatePath} is missing its Vite template. Rebuild the client output first.`,
        );
      })();
if (!existsSync(templatePath)) writeFileSync(templatePath, template);
const esc = (s) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
for (const page of pages) {
  const url = "https://www.zylforge.com" + page.path;
  const title =
    page.path === "/"
      ? "ZylForge — Build software. Engineer the physical world."
      : page.title + " | ZylForge";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description: page.description,
    url,
    isPartOf: {
      "@type": "WebSite",
      name: "ZylForge",
      url: "https://www.zylforge.com/",
      publisher: {
        "@type": "Organization",
        name: "Zylvex Technologies Limited",
      },
    },
    ...(page.path.startsWith("/products/")
      ? {
          about: {
            "@type": "Product",
            name: page.path.includes("zylcode")
              ? "ZylCode"
              : page.path.includes("learn")
                ? "ZylForge Learn"
                : "ZylForge Engineering",
            description: page.description,
            brand: { "@type": "Brand", name: "ZylForge" },
          },
        }
      : {}),
    ...(page.path !== "/"
      ? {
          breadcrumb: {
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://www.zylforge.com/",
              },
              { "@type": "ListItem", position: 2, name: page.title, item: url },
            ],
          },
        }
      : {}),
  };
  const seo = `<title>${esc(title)}</title><meta name="description" content="${esc(page.description)}"/><link rel="canonical" href="${url}"/><meta name="robots" content="noindex,nofollow"/><meta property="og:type" content="website"/><meta property="og:title" content="${esc(title)}"/><meta property="og:description" content="${esc(page.description)}"/><meta property="og:url" content="${url}"/><meta property="og:site_name" content="ZylForge"/><meta name="twitter:card" content="summary_large_image"/><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`;
  mkdirSync(OUTPUT_DIR + page.path, { recursive: true });
  /**
   * The client reads this instead of importing the content modules, which
   * measured at 1,260 kB of a 1,552 kB bundle. The data is resolved once here
   * and travels with the HTML, so hydration is exact and costs no extra
   * request. See `src/content/route-payload.ts`.
   */
  const payloadScript =
    `<script type="application/json" id="zf-route-payload">` +
    serializePayload(routePayload(page.path)) +
    `</script>`;
  // `render` is async: it waits for every Suspense boundary to resolve so that
  // lazily-loaded route components still appear in the prerendered HTML.
  const appHtml = await render(page.path);
  writeFileSync(
    OUTPUT_DIR + page.path + "index.html",
    template
      .replace(
        "<!--seo-->",
        seo +
          '<meta property="og:image" content="https://www.zylforge.com/media/social/og-image.png"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta property="og:image:alt" content="Build software. Engineer the physical world."/><meta name="twitter:image" content="https://www.zylforge.com/media/social/og-image.png"/><link rel="apple-touch-icon" href="/media/brand/apple-touch-icon.png"/>',
      )
      .replace("<!--app-html-->", appHtml)
      .replace("<!--route-payload-->", payloadScript),
  );
}
mkdirSync(`${OUTPUT_DIR}/media/brand`, { recursive: true });
mkdirSync(`${OUTPUT_DIR}/media/social`, { recursive: true });
mkdirSync(`${OUTPUT_DIR}/media/video`, { recursive: true });
mkdirSync(`${OUTPUT_DIR}/media/editorial`, { recursive: true });
/**
 * Published media copy list.
 *
 * Only reviewed, transcoded assets appear here. Source JPEGs are never copied:
 * `verify-static.mjs` fails the build if a .jpeg/.jpg reaches `dist`, and the
 * media manifest records which assets were reviewed out on content grounds.
 * Every path below must also have a `mediaSrc` in src/content/media-manifest.ts.
 */
const published = [
  "editorial/engineering-concept.png",
  "editorial/learn-measurement-concept.png",
  "editorial/aeri-workbench-concept.png",
  "editorial/services-planning-concept.png",
  "video/zylvex-brand-film-web-720p.mp4",
  "video/zylvex-brand-film-poster.webp",
  "social/og-image.png",
  "brand/apple-touch-icon.png",
  "brand/zylforge-favicon.png",
  "brand/zylforge-wordmark.webp",
  "brand/zylforge-wordmark-plate.webp",
  "brand/zylforge-lockup.webp",
  "brand/zylcode-lockup.webp",
  "brand/zylcode-mark.png",
  "brand/zylvex-lockup.webp",
  "brand/zylvex-mark.png",
  // Editorial concept derivatives published after content review.
  "hero/engineering-laboratory-sunset.webp",
  "hero/engineering-team-robotics.webp",
  "hero/engineering-pair-review.webp",
  "engineering/lattice-structure-study.webp",
  "engineering/robotic-welding-cell.webp",
  "engineering/part-lifecycle-stages.webp",
  "learn/students-ar-workshop.webp",
  "services/cnc-machining-coolant.webp",
  "services/institute-campus-prototyping.webp",
  "services/cleanroom-assembly.webp",
  "generated/zylforge-fabrication-hero-concept.webp",
  "generated/job-pack-hero-editorial-v2.webp",
  "generated/engineering-workspace-editorial-v2.webp",
  "generated/zylcode-workspace-editorial-v2.webp",
  "generated/learn-workshop-editorial-v2.webp",
  "generated/job-pack-journey-concept.webp",
  "generated/zylcode-spatial-concept.webp",
  "generated/learning-ecosystem-zylvex-garments-concept.webp",
];
/**
 * Motion derivatives are appended from the generated motion manifest rather
 * than typed out by hand, so the published set can never drift from what
 * `scripts/import-motion.mjs` actually imported and hashed. Seam previews and
 * raw originals are never in that manifest and therefore never ship.
 */
const motionManifest = JSON.parse(
  readFileSync("../../docs/website/evidence/motion-manifest.json", "utf8"),
);
for (const record of motionManifest.records) {
  for (const kind of ["webm", "mp4", "poster"]) {
    published.push(record.files[kind].path.replace(/^\/media\//, ""));
  }
}
for (const rel of published) {
  const dest = `${OUTPUT_DIR}/media/` + rel;
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync("public/media/" + rel, dest);
}
/**
 * The provisional SVG brand marks are no longer copied into the build.
 *
 * All four stay in `public/media/brand/` as reviewed source assets and
 * `check-media.mjs` still validates them for passivity and accessibility, but
 * nothing renders them: the favicon is now the owner-supplied mark
 * (`zylforge-favicon.png`, derived by `scripts/derive-brand-logos.py`).
 * Publishing an unreferenced asset only inflates the build.
 */
writeFileSync(`${OUTPUT_DIR}/robots.txt`, "User-agent: *\nDisallow: /\n");
writeFileSync(
  `${OUTPUT_DIR}/sitemap.xml`,
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages
      .filter((p) => p.path != "/404/")
      .map((p) => `<url><loc>https://www.zylforge.com${p.path}</loc></url>`)
      .join("") +
    "</urlset>",
);
writeFileSync(
  `${OUTPUT_DIR}/404.html`,
  readFileSync(`${OUTPUT_DIR}/404/index.html`),
);
// Private review ledger stays outside the published output directory.
writeFileSync(
  "../../docs/website/evidence/media-manifest.json",
  JSON.stringify(mediaManifest, null, 2) + "\n",
);
console.log(
  `Prerendered ${pages.length} routes. LOCAL REVIEW ONLY; indexing disabled.`,
);
