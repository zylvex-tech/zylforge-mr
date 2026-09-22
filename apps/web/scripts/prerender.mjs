import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { render, pages, mediaManifest } from "../dist-ssr/entry-server.js";
const template = readFileSync("dist/index.html", "utf8");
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
  const seo = `<title>${esc(title)}</title><meta name="description" content="${esc(page.description)}"/><link rel="canonical" href="${url}"/><meta name="robots" content="noindex,nofollow"/><meta property="og:type" content="website"/><meta property="og:title" content="${esc(title)}"/><meta property="og:description" content="${esc(page.description)}"/><meta property="og:url" content="${url}"/><meta property="og:site_name" content="ZylForge"/><meta name="twitter:card" content="summary"/><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>`;
  mkdirSync("dist" + page.path, { recursive: true });
  writeFileSync(
    "dist" + page.path + "index.html",
    template
      .replace(
        "<!--seo-->",
        seo +
          '<meta property="og:image" content="https://www.zylforge.com/media/social/og-image.png"/><meta property="og:image:width" content="1200"/><meta property="og:image:height" content="630"/><meta property="og:image:alt" content="Build software. Engineer the physical world."/><meta name="twitter:image" content="https://www.zylforge.com/media/social/og-image.png"/><link rel="apple-touch-icon" href="/media/brand/apple-touch-icon.png"/>',
      )
      .replace("<!--app-html-->", render(page.path)),
  );
}
mkdirSync("dist/media/brand", { recursive: true });
mkdirSync("dist/media/social", { recursive: true });
mkdirSync("dist/media/video", { recursive: true });
mkdirSync("dist/media/editorial", { recursive: true });
copyFileSync(
  "public/media/editorial/engineering-concept.png",
  "dist/media/editorial/engineering-concept.png",
);
copyFileSync(
  "public/media/editorial/learn-measurement-concept.png",
  "dist/media/editorial/learn-measurement-concept.png",
);
copyFileSync(
  "public/media/editorial/aeri-workbench-concept.png",
  "dist/media/editorial/aeri-workbench-concept.png",
);
copyFileSync(
  "public/media/editorial/services-planning-concept.png",
  "dist/media/editorial/services-planning-concept.png",
);
copyFileSync(
  "public/media/video/zylvex-brand-film-web-720p.mp4",
  "dist/media/video/zylvex-brand-film-web-720p.mp4",
);
copyFileSync(
  "public/media/video/zylvex-brand-film-poster.webp",
  "dist/media/video/zylvex-brand-film-poster.webp",
);
copyFileSync(
  "public/media/social/og-image.png",
  "dist/media/social/og-image.png",
);
copyFileSync(
  "public/media/brand/apple-touch-icon.png",
  "dist/media/brand/apple-touch-icon.png",
);
for (const file of [
  "zylforge-logo-full-dark.svg",
  "zylforge-logo-full-light.svg",
  "zylforge-logo-monochrome.svg",
  "zylforge-mark-compact.svg",
])
  copyFileSync("public/media/brand/" + file, "dist/media/brand/" + file);
writeFileSync("dist/robots.txt", "User-agent: *\nDisallow: /\n");
writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    pages
      .filter((p) => p.path != "/404/")
      .map((p) => `<url><loc>https://www.zylforge.com${p.path}</loc></url>`)
      .join("") +
    "</urlset>",
);
writeFileSync("dist/404.html", readFileSync("dist/404/index.html"));
// Private review ledger stays outside the published output directory.
writeFileSync(
  "../../docs/website/evidence/media-manifest.json",
  JSON.stringify(mediaManifest, null, 2) + "\n",
);
console.log(
  `Prerendered ${pages.length} routes. LOCAL REVIEW ONLY; indexing disabled.`,
);
