/**
 * Immersive release-candidate visual capture.
 *
 * Captures the ambient layer, the commercial Job Pack flow and the
 * documentation shell across the eight themes and the four target widths, and
 * asserts that every poster actually decoded.
 *
 * Usage: node scripts/shoot-immersive.cjs [baseUrl]
 */
const { chromium } = require("playwright");
const fs = require("node:fs");

const BASE = process.argv[2] || "http://127.0.0.1:4174";
const OUT = "../../docs/website/evidence/immersive";

/** Theme sweep: one representative surface for every theme. */
const THEMES = [
  "zylforge",
  "forge",
  "precision",
  "blueprint",
  "alloy",
  "field",
  "midnight",
  "ocean",
];

const THEME_SHOTS = THEMES.map((theme) => ({
  path: "/",
  name: `theme-home-${theme}`,
  theme,
  width: 1440,
  height: 1000,
}));

/** Width sweep on the homepage. */
const WIDTH_SHOTS = [390, 768, 1024, 1440].map((width) => ({
  path: "/",
  name: `home-${width}`,
  theme: "zylforge",
  width,
  height: width <= 390 ? 844 : 1000,
}));

/** Surface sweep at desktop width, dark and light. */
const SURFACE_PATHS = [
  ["/", "home"],
  ["/services/fabrication-job-pack/", "job-pack"],
  ["/products/zylforge-engineering/", "engineering"],
  ["/products/zylcode/", "zylcode"],
  ["/learn/", "learn"],
  ["/aeri/", "aeri"],
  ["/docs/", "docs"],
  ["/gallery/", "gallery"],
  ["/contact/", "contact"],
];

const SURFACE_SHOTS = SURFACE_PATHS.flatMap(([path, label]) =>
  ["zylforge", "precision"].map((theme) => ({
    path,
    name: `surface-${label}-${theme}`,
    theme,
    width: 1440,
    height: 1100,
  })),
);

const SHOTS = [...WIDTH_SHOTS, ...THEME_SHOTS, ...SURFACE_SHOTS];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: "msedge" });
  const failures = [];
  let brokenImages = 0;

  for (const shot of SHOTS) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      deviceScaleFactor: 1,
    });
    // Seed the theme and force motion off so captures are deterministic and
    // the poster (not a mid-loop frame) is what gets recorded.
    await context.addInitScript(
      ([theme]) => {
        try {
          localStorage.setItem("zf-theme", theme);
          localStorage.setItem("zf-reduce-motion", "reduce");
        } catch (e) {}
      },
      [shot.theme],
    );
    const page = await context.newPage();
    const response = await page.goto(BASE + shot.path, {
      waitUntil: "networkidle",
      timeout: 45000,
    });
    if (!response || !response.ok()) {
      failures.push(`${shot.name}: HTTP ${response && response.status()}`);
    }
    // Make every image eager and wait for decode before capturing.
    await page.evaluate(async () => {
      const imgs = Array.from(document.querySelectorAll("img"));
      imgs.forEach((img) => {
        img.loading = "eager";
      });
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise((res) => {
                img.addEventListener("load", res, { once: true });
                img.addEventListener("error", res, { once: true });
              }),
        ),
      );
    });
    const broken = await page.evaluate(
      () =>
        Array.from(document.querySelectorAll("img")).filter(
          (img) => img.complete && img.naturalWidth === 0,
        ).length,
    );
    brokenImages += broken;
    if (broken > 0) failures.push(`${shot.name}: ${broken} broken image(s)`);

    const atmosphere = await page.evaluate(
      () => document.documentElement.dataset.atmosphere,
    );
    await page.screenshot({
      path: `${OUT}/${shot.name}.png`,
      fullPage: false,
    });
    console.log(
      `  ${shot.name.padEnd(34)} ${shot.width}x${shot.height}  theme=${shot.theme}  atmosphere=${atmosphere}  broken=${broken}`,
    );
    await context.close();
  }

  await browser.close();
  console.log(`\nCaptured ${SHOTS.length} screenshots into ${OUT}`);
  if (brokenImages)
    console.log(`Broken images across all shots: ${brokenImages}`);
  if (failures.length) {
    console.log("FAILURES:");
    for (const f of failures) console.log("  " + f);
    process.exit(1);
  }
  console.log("No broken images, no failed navigations.");
})();
