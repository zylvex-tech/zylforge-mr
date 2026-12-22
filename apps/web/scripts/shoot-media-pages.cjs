/**
 * Local visual check for the published concept media.
 *
 * Serves nothing itself — point it at a running preview server. Captures the
 * pages that gained editorial media so the placement and captions can be
 * reviewed, and asserts that every new image actually decoded (a broken
 * reference would otherwise only show up as a broken-image icon).
 *
 * Usage: node scripts/shoot-media-pages.cjs [baseUrl]
 */
const { chromium } = require("playwright");
const fs = require("node:fs");

const BASE = process.argv[2] || "http://127.0.0.1:4174";
const OUT = "../../docs/website/evidence";

const SHOTS = [
  { path: "/", name: "media-home-1440", width: 1440, height: 1000 },
  { path: "/", name: "media-home-390", width: 390, height: 844 },
  { path: "/gallery/", name: "media-gallery-1440", width: 1440, height: 1400 },
  {
    path: "/products/zylforge-engineering/cad/",
    name: "media-cad-1440",
    width: 1440,
    height: 1100,
  },
  {
    path: "/services/bom-cut-list/",
    name: "media-bom-1440",
    width: 1440,
    height: 1100,
  },
  {
    path: "/aeri/programmes/",
    name: "media-aeri-1440",
    width: 1440,
    height: 1100,
  },
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const problems = [];

  for (const shot of SHOTS) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      colorScheme: "dark",
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => problems.push(`${shot.path}: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") problems.push(`${shot.path}: ${m.text()}`);
    });

    const response = await page.goto(BASE + shot.path, {
      waitUntil: "networkidle",
    });
    if (!response || !response.ok())
      problems.push(`${shot.path}: HTTP ${response && response.status()}`);

    // Force every deferred image to fetch, then wait for all of them to settle.
    // Most media is `loading="lazy"`, so an un-scrolled page would otherwise
    // report every below-the-fold image as not yet decoded.
    await page.evaluate(() => {
      for (const img of document.querySelectorAll("img")) img.loading = "eager";
    });
    await page
      .waitForFunction(
        () =>
          [...document.querySelectorAll("img")].every((img) => img.complete),
        null,
        { timeout: 20000 },
      )
      .catch(() => {});

    // Every <img> must have decoded to a non-zero intrinsic size.
    const broken = await page.evaluate(() =>
      [...document.querySelectorAll("img")]
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src")),
    );
    if (broken.length)
      problems.push(`${shot.path}: broken ${broken.join(", ")}`);

    // Report horizontal overflow, which the responsive checks care about.
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    if (overflow) problems.push(`${shot.path}: horizontal overflow`);

    await page.screenshot({ path: `${OUT}/${shot.name}.png`, fullPage: true });
    const count = await page.evaluate(
      () => document.querySelectorAll("img").length,
    );
    console.log(`${shot.name.padEnd(24)} ${shot.width}px  images=${count}  ok`);
    await context.close();
  }

  await browser.close();
  if (problems.length) {
    console.error("\nPROBLEMS:\n" + problems.map((p) => " - " + p).join("\n"));
    process.exit(1);
  }
  console.log("\nPASS: all captured pages loaded every image with no errors.");
})();
