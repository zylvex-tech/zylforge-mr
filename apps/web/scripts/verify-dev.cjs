const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  for (const path of ["/", "/products/zylcode/index.html", "/request-quote/"]) {
    await page.goto("http://127.0.0.1:5174" + path);
    await page.locator("h1").waitFor();
    await page.locator(".identity .official-wordmark:visible").waitFor();
    assert.equal(await page.locator("h1").count(), 1);
  }
  assert.deepEqual(errors, []);
  await page.goto("http://127.0.0.1:5174/");
  await page.locator(".identity .official-wordmark:visible").waitFor();
  await page.screenshot({
    path: "../../docs/website/evidence/website-desktop-first-screen.png",
  });
  await page.setViewportSize({ width: 390, height: 900 });
  await page.screenshot({
    path: "../../docs/website/evidence/website-mobile-first-screen.png",
  });
  fs.writeFileSync(
    "../../docs/website/evidence/development-checks.json",
    JSON.stringify(
      {
        date: "2026-09-18",
        browser: await browser.version(),
        paths: ["/", "/products/zylcode/index.html", "/request-quote/"],
        errors,
        scope:
          "Local Vite development mode, direct index.html URL, identity loaded",
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "PASS: development pages, direct HTML route and logo fonts; zero browser errors.",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
