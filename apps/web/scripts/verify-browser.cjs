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
    // Stamped at run time so the evidence file always states when it was taken.
    date: new Date().toISOString().slice(0, 10),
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
    // A <label> that wraps a <select> absorbs every <option>'s text into the
    // field's accessible name, so a screen reader announces the whole option
    // list instead of the field name. Each select must therefore carry its own
    // aria-label (or an explicit label[for]), not rely on the wrapping label.
    const unnamedSelects = await page.evaluate(() =>
      [...document.querySelectorAll("select")]
        .filter((s) => {
          if (s.getAttribute("aria-label")) return false;
          if (s.getAttribute("aria-labelledby")) return false;
          if (s.id && document.querySelector(`label[for="${s.id}"]`))
            return false;
          return true;
        })
        .map((s) => s.name || s.id || "(unnamed select)"),
    );
    assert.equal(
      unnamedSelects.length,
      0,
      p + " select without an accessible name: " + unnamedSelects.join(", "),
    );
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
  await page.locator(".identity .official-wordmark:visible").waitFor();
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
    await page.locator(".identity .official-wordmark:visible").waitFor();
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
  // An incomplete brief must not produce a draft, and the draft-only notice
  // has to be on the page before any field is filled in.
  await page.getByRole("button", { name: "Prepare local brief" }).click();
  assert.equal(await page.locator("#prepared-draft").count(), 0);
  assert.ok(
    (await page.locator("main").innerText()).includes(
      "Nothing here is submitted to a server",
    ),
    "job pack draft-only notice",
  );
  await page.getByLabel("Name", { exact: true }).fill("Internal review");
  await page
    .getByLabel("Email", { exact: true })
    .fill("review@example.invalid");
  await page
    .getByLabel("Job type", { exact: true })
    .selectOption("Bracket or mounting plate");
  await page
    .getByLabel("Material", { exact: true })
    .selectOption("Material not yet decided");
  await page.getByLabel("Units", { exact: true }).selectOption("Inches (in)");
  await page.getByLabel("Quantity", { exact: true }).fill("12");
  await page.getByRole("checkbox", { name: "Bill of materials" }).check();
  await page.getByRole("checkbox", { name: "Cut list / nesting list" }).check();
  await page
    .getByLabel("Notes", { exact: true })
    .fill(
      "Internal local test: prepare a bracket documentation scope from supplied dimensions.",
    );
  await page.getByRole("button", { name: "Prepare local brief" }).click();
  const jobPackDraft = await page.locator("#prepared-draft").textContent();
  for (const expected of [
    "Units: Inches (in)",
    "Material: Material not yet decided",
    "Quantity: 12",
    "Bill of materials",
    "Cut list / nesting list",
  ])
    assert.ok(jobPackDraft.includes(expected), expected);
  await page.screenshot({
    path: `${out}/website-job-pack-draft.png`,
    fullPage: true,
  });
  // Changing an input must discard the brief, not leave a stale one on screen.
  await page
    .getByLabel("Units", { exact: true })
    .selectOption("Millimetres (mm)");
  assert.equal(await page.locator("#prepared-draft").count(), 0);
  assert.ok(
    (await page.locator("main").innerText()).includes("Details changed"),
    "stale brief notice",
  );
  result.checks.push(
    "Job Pack draft requires a name and valid email, carries units, material, quantity and selected documents, states draft-only behaviour, and is discarded when an input changes",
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
  // Identity and font loading are separate concerns. The identity is reviewed
  // source artwork served as an image, so a webfont failure cannot blank it;
  // what a webfont failure must not do is remove the page's text. The
  // plain-text identity appears when the wordmark image itself fails.
  const fallback = await browser.newContext();
  await fallback.route("**/*.woff*", (r) => r.abort());
  const fp = await fallback.newPage();
  await fp.goto("http://127.0.0.1:4174/");
  await fp.evaluate(() => document.fonts.ready);
  assert.ok(
    (await fp.locator("h1").innerText()).trim().length > 0,
    "page text survives a webfont failure",
  );
  await fp.locator(".identity .official-wordmark:visible").waitFor();
  await fallback.close();
  const noLogo = await browser.newContext();
  // Read the identity assets off the rendered page instead of naming one here.
  // The previous version hardcoded `zylforge-official-wordmark.jpg`, so when the
  // wordmark was replaced on 2026-09-28 the abort silently stopped matching any
  // request, the fallback correctly never appeared, and this check failed while
  // testing nothing. Reading the src makes the check survive an asset rename.
  const identitySrcs = await page.evaluate(() =>
    [...document.querySelectorAll(".identity img")].map((i) =>
      i.getAttribute("src"),
    ),
  );
  assert.ok(
    identitySrcs.length > 0,
    "the header identity must render an image element",
  );
  for (const src of identitySrcs)
    await noLogo.route(`**${src}`, (r) => r.abort());
  const lp = await noLogo.newPage();
  await lp.goto("http://127.0.0.1:4174/");
  await lp.locator(".identity-fallback").waitFor({ state: "visible" });
  await noLogo.close();
  result.checks.push(
    "Webfont failure leaves page text and wordmark intact; wordmark image failure falls back to a plain-text identity",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
    "auto",
  );
  result.checks.push("Reduced motion disables smooth scroll");
  // Reflow at 200% zoom, measured as a halved CSS viewport — which is what a
  // real 200% browser zoom does. `body { zoom: 2 }` is not equivalent: it
  // scales elements without reducing innerWidth, so the width-based media
  // queries that perform the reflow never fire. Under that technique the
  // header reported 2758px of scroll width against a 1440px viewport, while
  // the real 200% condition has no overflow on any route.
  await page.setViewportSize({ width: 720, height: 1000 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "200 percent zoom reflow overflow (720px viewport)",
  );
  await page.screenshot({
    path: `${out}/website-job-pack-css-zoom-200.png`,
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  result.checks.push(
    "200% zoom reflow on the Job Pack page verified as a halved viewport; native browser zoom and screen-reader review not yet verified",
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
  /* ------------------------------------------------------------------ */
  /* Gallery                                                             */
  /* ------------------------------------------------------------------ */
  // The gallery is where a filter silently rots. The previous taxonomy
  // exposed 12 filters for 21 items and four of them (Android, iOS,
  // Documents, Evidence) could only ever render the empty state, because
  // nothing tested this surface at all. This block walks every filter,
  // asserts each returns items, asserts each changes the result set, checks
  // the motion clip's owner verdict, and exercises the keyboard path and the
  // mobile layout.
  const gal = await context.newPage();
  await gal.goto("http://127.0.0.1:4174/gallery/");
  const filterRow = gal.locator(".filter-row");
  const filterNames = await filterRow.locator("button").allInnerTexts();
  assert.ok(
    filterNames.length >= 2,
    "the gallery must expose category filters",
  );

  const gridCount = () => gal.locator(".media-grid figure").count();
  const allCount = await gridCount();
  assert.ok(allCount > 0, "the gallery must render at least one item");

  const emptyFilters = [];
  const unchangedFilters = [];
  for (const name of filterNames) {
    const button = filterRow.getByRole("button", { name, exact: true });
    await button.click();
    assert.equal(
      await button.getAttribute("aria-pressed"),
      "true",
      `filter "${name}" must report itself as pressed`,
    );
    const n = await gridCount();
    if (n === 0) emptyFilters.push(name);
    else if (name !== "All" && n === allCount) unchangedFilters.push(name);
  }
  assert.deepEqual(
    emptyFilters,
    [],
    `gallery filters that can only render an empty state: ${emptyFilters.join(", ")}`,
  );
  assert.deepEqual(
    unchangedFilters,
    [],
    `gallery filters that do not change the result set: ${unchangedFilters.join(", ")}`,
  );
  assert.equal(
    await filterRow
      .getByRole("button", { name: "All", exact: true })
      .getAttribute("aria-pressed"),
    "false",
    "only the active filter may report itself as pressed",
  );

  // Motion placement. The ZylCode clip carries an owner verdict of
  // GALLERY_ONLY, so the gallery is the only surface permitted to render it
  // and it must render exactly that clip and nothing else.
  const galleryMotion = await gal.evaluate(() =>
    [...document.querySelectorAll("[data-motion-id]")].map((el) => ({
      id: el.getAttribute("data-motion-id"),
      placement: el.getAttribute("data-motion-placement"),
    })),
  );
  assert.deepEqual(
    galleryMotion,
    [{ id: "zylcode", placement: "GALLERY_ONLY" }],
    "the gallery must render exactly the gallery-only clip",
  );

  // Keyboard path: the item viewer is a <dialog> opened by a button, so it
  // must be reachable and operable without a pointer, and Escape must close it.
  await filterRow.getByRole("button", { name: "All", exact: true }).click();
  const opener = gal.locator(".media-grid figure button").first();
  await opener.focus();
  await gal.keyboard.press("Enter");
  await gal
    .locator("dialog.gallery-dialog[open]")
    .waitFor({ state: "visible" });
  await gal.keyboard.press("Escape");
  await gal
    .locator("dialog.gallery-dialog[open]")
    .waitFor({ state: "detached", timeout: 2000 });
  assert.equal(
    await gal.locator("dialog.gallery-dialog[open]").count(),
    0,
    "Escape must close the gallery dialog",
  );

  // Mobile layout.
  await gal.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await gal.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "gallery overflow at 390px",
  );
  await gal.screenshot({
    path: `${out}/website-gallery-390.png`,
    fullPage: true,
  });
  await gal.close();
  result.checks.push(
    `Gallery: ${filterNames.length} filters, every one returns items and changes the result set, ` +
      `gallery-only motion clip honoured, keyboard dialog open/close, no overflow at 390px`,
  );

  /* ------------------------------------------------------------------ */
  /* Resources                                                           */
  /* ------------------------------------------------------------------ */
  // The resource library has a search field and a subject filter, and the
  // same class of defect the gallery block exists to catch applies here: a
  // category with no items renders only the empty state, and nothing tested
  // this surface. The selectors below are structural rather than class-based,
  // because a CSS-module class name compiles to a hashed name — a locator
  // written against it matches nothing and the assertion passes vacuously.
  const res = await context.newPage();
  await res.goto("http://127.0.0.1:4174/resources/");
  const library = res.locator(
    "section[aria-labelledby=resource-library-title]",
  );
  const searchBox = library.locator('input[type="search"]');
  const subject = library.locator("select");
  const cards = () => library.locator("article").count();

  const total = await cards();
  assert.ok(
    total > 0,
    "the resource library must render at least one resource",
  );
  assert.equal(
    (await library.locator('p[aria-live="polite"]').innerText()).trim(),
    `${total} published resources`,
    "the announced count must match the number of rendered resources",
  );

  const subjects = await subject.locator("option").allInnerTexts();
  assert.ok(subjects.length >= 2, "the library must expose subject filters");
  const emptySubjects = [];
  const unchangedSubjects = [];
  for (const name of subjects) {
    await subject.selectOption({ label: name });
    const n = await cards();
    if (n === 0) emptySubjects.push(name);
    else if (name !== "All" && n === total) unchangedSubjects.push(name);
  }
  assert.deepEqual(
    emptySubjects,
    [],
    `resource subjects that can only render an empty state: ${emptySubjects.join(", ")}`,
  );
  assert.deepEqual(
    unchangedSubjects,
    [],
    `resource subjects that do not change the result set: ${unchangedSubjects.join(", ")}`,
  );

  await subject.selectOption({ label: "All" });
  await searchBox.fill("zzzznomatch");
  assert.equal(await cards(), 0, "a search with no match must render no cards");
  assert.ok(
    (await library
      .locator("p")
      .filter({ hasText: "No published resource matches" })
      .count()) > 0,
    "a search with no match must say so",
  );
  await searchBox.fill("");
  assert.equal(
    await cards(),
    total,
    "clearing the search must restore every resource",
  );

  await res.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await res.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "resource library overflow at 390px",
  );
  await res.close();
  result.checks.push(
    `Resources: ${total} resources, ${subjects.length} subject filters, every one returns items ` +
      `and changes the result set, empty search state, no overflow at 390px`,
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
