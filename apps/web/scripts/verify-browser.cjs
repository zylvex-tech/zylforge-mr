const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const out = "../../docs/website/evidence";
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: "dark",
  });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("request", (r) =>
    requests.push({ url: r.url(), method: r.method() }),
  );
  const result = {
    date: "2026-09-18",
    browser: await browser.version(),
    routes: [],
    widths: [],
    themes: [],
    checks: [],
    responsiveCases: 0,
    contrast: [],
  };
  const paths = [
    ...fs
      .readFileSync("dist/sitemap.xml", "utf8")
      .matchAll(/<loc>https:\/\/www.zylforge.com(.*?)<\/loc>/g),
  ].map((x) => x[1]);
  paths.push("/404/");
  for (const p of paths) {
    await page.goto("http://127.0.0.1:4174" + p);
    await page.locator("h1").waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator("h1").count(), 1);
    assert.ok((await page.locator("main").innerText()).length > 350, p);
    for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        p + " overflow " + width,
      );
      result.responsiveCases++;
    }
    result.routes.push(p);
  }
  await page.goto("http://127.0.0.1:4174/");
  await page.locator(".identity svg:visible").waitFor();
  for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "overflow at " + width,
    );
    result.widths.push(width);
    if (width === 390 || width === 1440)
      await page.screenshot({
        path: `${out}/website-home-${width}.png`,
        fullPage: true,
      });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  for (const t of [
    "zylforge",
    "forge",
    "precision",
    "blueprint",
    "alloy",
    "field",
    "midnight",
    "ocean",
  ]) {
    await page.getByLabel("Website theme").selectOption(t);
    await page.reload();
    assert.equal(await page.locator("html").getAttribute("data-theme"), t);
    await page.locator(".identity svg:visible").waitFor();
    result.themes.push(t);
    const colors = await page.evaluate(() => {
      const s = getComputedStyle(document.documentElement);
      return Object.fromEntries(
        ["canvas", "panel", "ink", "muted", "action", "on-action"].map((k) => [
          k,
          s.getPropertyValue("--" + k).trim(),
        ]),
      );
    });
    const lum = (hex) => {
      const c = hex
        .replace("#", "")
        .match(/../g)
        .map((x) => parseInt(x, 16) / 255)
        .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
      return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    };
    const contrast = (a, b) =>
      (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const ratios = {
      body: contrast(colors.ink, colors.canvas),
      muted: contrast(colors.muted, colors.panel),
      button: contrast(colors["on-action"], colors.action),
    };
    for (const [name, ratio] of Object.entries(ratios))
      assert.ok(ratio >= 4.5, t + " " + name + " contrast " + ratio);
    result.contrast.push({ theme: t, ...ratios });
    if (t === "precision")
      await page.screenshot({
        path: `${out}/website-light-1440.png`,
        fullPage: true,
      });
  }
  await page.getByLabel("Website theme").selectOption("zylforge");
  await page.locator(".mega > summary").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".mega").getAttribute("open"), "");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".mega").getAttribute("open"), null);
  assert.equal(
    await page
      .locator(".mega > summary")
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await page.locator(".mega > summary").click();
  await page.mouse.click(6, 400);
  assert.equal(await page.locator(".mega").getAttribute("open"), null);
  result.checks.push(
    "Products mega-menu: keyboard opens; Escape closes and refocuses; click outside closes",
  );
  await page.setViewportSize({ width: 768, height: 1000 });
  await page.locator(".navigation > summary").focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".navigation").getAttribute("open"), "");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".navigation").getAttribute("open"), null);
  assert.equal(
    await page
      .locator(".navigation > summary")
      .evaluate((e) => e === document.activeElement),
    true,
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  result.checks.push(
    "Compact menu (768px): keyboard opens; Escape closes and refocuses",
  );
  await page.goto("http://127.0.0.1:4174/request-quote/");
  await page.getByRole("button", { name: "Prepare draft" }).click();
  assert.equal(await page.locator(".draft").count(), 0);
  await page.getByLabel("Name *", { exact: true }).fill("Internal review");
  await page
    .getByLabel("Email *", { exact: true })
    .fill("review@example.invalid");
  await page
    .getByLabel("Brief *", { exact: true })
    .fill(
      "Internal local test only. Please prepare a reviewed material schedule scope.",
    );
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Prepare draft" }).click();
  await page
    .getByText("Draft prepared. Nothing has been sent.", { exact: false })
    .waitFor();
  assert.ok(
    (
      await page.getByLabel("Prepared draft", { exact: true }).inputValue()
    ).includes("NGN"),
  );
  await page.screenshot({
    path: `${out}/website-quote-draft.png`,
    fullPage: true,
  });
  await page.getByLabel("Name *", { exact: true }).fill("Changed review");
  assert.equal(await page.locator(".draft").count(), 0);
  result.checks.push(
    "Required-field validation; draft preparation; currency; stale-draft invalidation",
  );
  await page.goto("http://127.0.0.1:4174/request-job-pack/");
  await page.getByLabel("Name *", { exact: true }).fill("Internal review");
  await page
    .getByLabel("Email *", { exact: true })
    .fill("review@example.invalid");
  await page.getByLabel("Unit system").selectOption("Inches");
  await page.getByLabel("Material or grade").fill("Grade to be confirmed");
  await page.getByLabel("Quantity").fill("12 trial parts");
  await page.getByRole("checkbox", { name: "Bill of materials" }).check();
  await page.getByRole("checkbox", { name: "Cut list" }).check();
  await page
    .getByLabel("Brief *", { exact: true })
    .fill(
      "Internal local test: prepare a bracket documentation scope from supplied dimensions.",
    );
  await page
    .getByRole("checkbox", { name: /I understand this prepares a local draft/ })
    .check();
  await page.getByRole("button", { name: "Prepare draft" }).click();
  const jobPackDraft = await page
    .getByLabel("Prepared draft", { exact: true })
    .inputValue();
  for (const expected of [
    "Units: Inches",
    "Material: Grade to be confirmed",
    "Quantity: 12 trial parts",
    "Requested document: Bill of materials",
    "Requested document: Cut list",
  ])
    assert.ok(jobPackDraft.includes(expected), expected);
  await page.screenshot({
    path: `${out}/website-job-pack-draft.png`,
    fullPage: true,
  });
  await page.getByLabel("Unit system").selectOption("Millimetres");
  assert.equal(await page.locator(".draft").count(), 0);
  result.checks.push(
    "Job Pack draft includes units, material, quantity and selected documents; edited input invalidates it",
  );
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "job pack overflow " + width,
    );
  }
  const nojs = await browser.newContext({ javaScriptEnabled: false });
  const plain = await nojs.newPage();
  await plain.goto("http://127.0.0.1:4174/products/zylforge-engineering/");
  assert.ok(
    (await plain.locator("main").innerText()).includes(
      "What must be true before the model can be trusted?",
    ),
  );
  await plain.locator(".mega > summary").click();
  assert.ok(
    await plain.getByRole("navigation", { name: "Primary" }).isVisible(),
  );
  assert.ok(
    (await plain.locator(".mega > summary").innerText()).includes("Products"),
  );
  await plain.setViewportSize({ width: 768, height: 1000 });
  await plain.locator(".navigation > summary").click();
  assert.ok(await plain.locator(".navigation nav").isVisible());
  result.checks.push(
    "Substantive content and native navigation without JavaScript (mega-menu and compact menu)",
  );
  await plain.goto("http://127.0.0.1:4174/contact/");
  assert.ok(
    await plain.getByRole("button", { name: "Prepare draft" }).isDisabled(),
  );
  result.checks.push(
    "No-JS form stays disabled to prevent native GET submission",
  );
  await nojs.close();
  const fallback = await browser.newContext();
  await fallback.route("**/*.woff*", (r) => r.abort());
  const fp = await fallback.newPage();
  await fp.goto("http://127.0.0.1:4174/");
  await fp.evaluate(() => document.fonts.ready);
  assert.ok(await fp.locator(".identity-fallback").isVisible());
  await fallback.close();
  result.checks.push("Original-font failure preserves plain text identity");
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
    "auto",
  );
  result.checks.push("Reduced motion disables smooth scroll");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => (document.body.style.zoom = "2"));
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "200 percent CSS zoom overflow",
  );
  await page.screenshot({
    path: `${out}/website-job-pack-css-zoom-200.png`,
    fullPage: true,
  });
  await page.evaluate(() => (document.body.style.zoom = ""));
  result.checks.push(
    "200% CSS zoom reflow on Job Pack page; native browser zoom and screen-reader review not yet verified",
  );
  const storage = await browser.newContext({ colorScheme: "light" });
  await storage.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  const sp = await storage.newPage();
  await sp.goto("http://127.0.0.1:4174/");
  assert.equal(
    await sp.locator("html").getAttribute("data-theme"),
    "precision",
  );
  await sp.getByLabel("Website theme").selectOption("ocean");
  assert.equal(await sp.locator("html").getAttribute("data-theme"), "ocean");
  await storage.close();
  result.checks.push(
    "Storage blocked: system-light fallback and manual selection remain functional",
  );
  const system = await browser.newContext({ colorScheme: "light" });
  const sy = await system.newPage();
  await sy.goto("http://127.0.0.1:4174/");
  await sy.getByLabel("Website theme").selectOption("forge");
  await sy.emulateMedia({ colorScheme: "dark" });
  assert.equal(await sy.locator("html").getAttribute("data-theme"), "forge");
  await system.close();
  result.checks.push("Explicit theme overrides subsequent system-color change");
  const missing = await context.newPage();
  const response = await missing.goto(
    "http://127.0.0.1:4174/not-a-real-route/",
  );
  assert.equal(response.status(), 404);
  assert.ok(
    (await missing.locator("h1").innerText()).includes("not on the drawing"),
  );
  await missing.close();
  result.checks.push(
    "Unknown route has useful page and HTTP 404 in local preview",
  );
  assert.deepEqual(errors, []);
  assert.equal(requests.filter((r) => r.method === "POST").length, 0);
  assert.ok(requests.every((r) => r.url.startsWith("http://127.0.0.1:4174/")));
  result.checks.push(
    "No console/page errors, external requests or POST submissions",
  );
  const baseline = JSON.parse(
    fs.readFileSync(out + "/provisional-logo-inspection.json"),
  );
  const hash = (p) =>
    crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
  for (const f of baseline.files)
    assert.equal(hash("../../" + f.path), f.sha256);
  const presentJpegs = baseline.jpegBaseline.filter((f) =>
    fs.existsSync(f.path),
  );
  for (const f of presentJpegs) assert.equal(hash(f.path), f.sha256);
  result.checks.push(
    `Four SVGs and ${presentJpegs.length} present JPEG hashes unchanged`,
  );
  fs.writeFileSync(
    out + "/website-browser-checks.json",
    JSON.stringify(result, null, 2) + "\n",
  );
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
