/**
 * Enumerate every horizontal-overflow failure instead of stopping at the first.
 *
 * `verify-browser.cjs` asserts on the first offending route/width pair, which
 * hides how widespread a reflow defect is. This script walks the whole sitemap
 * at the same eight widths, reports every failure, and names the widest
 * offending element so the CSS fix has a target.
 *
 * Usage:  node scripts/serve-dist.mjs 4174   # in one shell
 *         node scripts/diag-overflow.cjs     # in another
 */
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");

const ORIGIN = process.env.ZF_ORIGIN || "http://127.0.0.1:4174";
const SITEMAP = path.resolve(__dirname, "../dist/sitemap.xml");
const WIDTHS = [320, 360, 390, 430, 768, 1024, 1440, 1920];

(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "dark",
  });
  const page = await context.newPage();

  const paths = [
    ...fs
      .readFileSync(SITEMAP, "utf8")
      .matchAll(/<loc>https:\/\/www\.zylforge\.com(.*?)<\/loc>/g),
  ].map((m) => m[1]);
  paths.push("/404/");

  const failures = [];
  let cases = 0;

  for (const route of paths) {
    await page.goto(ORIGIN + route);
    await page.locator("h1").waitFor();
    await page.evaluate(() => document.fonts.ready);

    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 1000 });
      const result = await page.evaluate(() => {
        const over = document.documentElement.scrollWidth - window.innerWidth;
        let worst = null;
        if (over > 1) {
          for (const el of document.querySelectorAll("main *")) {
            const rect = el.getBoundingClientRect();
            const excess = rect.right - window.innerWidth;
            if (excess > 1 && (!worst || excess > worst.excess)) {
              worst = {
                excess: Math.round(excess),
                tag: el.tagName.toLowerCase(),
                cls: String(el.className || "").slice(0, 60),
                text: (el.textContent || "").trim().slice(0, 60),
              };
            }
          }
        }
        return { over: Math.round(over), worst };
      });
      cases++;
      if (result.over > 1) failures.push({ route, width, ...result });
    }
  }

  console.log(
    `CASES: ${cases}  ROUTES: ${paths.length}  WIDTHS: ${WIDTHS.length}`,
  );
  console.log(`OVERFLOW FAILURES: ${failures.length}`);

  const byRoute = {};
  for (const f of failures) (byRoute[f.route] ||= []).push(f.width);
  for (const [route, widths] of Object.entries(byRoute))
    console.log(`  ${route}  widths=${widths.join(",")}`);

  if (failures.length) {
    console.log("\nDETAIL:");
    for (const f of failures)
      console.log(
        `  ${f.route} @${f.width} overflow=${f.over}px  <${f.worst?.tag} class="${f.worst?.cls}"> "${f.worst?.text}"`,
      );
  }

  await browser.close();
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
