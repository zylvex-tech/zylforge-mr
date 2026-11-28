import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
const paths = [
  "/",
  "/products/zylforge-engineering/",
  "/products/zylcode/",
  "/products/zylforge-learn/",
  "/learn/android/",
  "/learn/ios/",
  "/services/",
  "/services/fabrication-job-pack/",
  "/services/bom-cut-list/",
  "/solutions/",
  "/developers/",
  "/releases/",
  "/roadmap/",
  "/evidence/",
  "/trust/",
  "/limitations/",
  "/company/",
  "/company/zylvex-technologies/",
  "/contact/",
  "/request-quote/",
  "/legal/privacy/",
  "/legal/terms/",
  "/legal/eula/",
  "/404/",
];
test("all release routes contain substantial HTML and unique metadata", () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const p of paths) {
    const f = "dist" + p + "index.html";
    assert.ok(existsSync(f), f);
    const h = readFileSync(f, "utf8");
    assert.match(h, /<h1[ >]/);
    assert.ok(h.includes("<main"));
    assert.ok(
      h.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<[^>]*>/g, " ")
        .length > 350,
      p,
    );
    const t = h.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(!titles.has(t));
    titles.add(t);
    const description = h.match(
      /<meta name="description" content="([^"]*)"/,
    )[1];
    assert.ok(!descriptions.has(description));
    descriptions.add(description);
    JSON.parse(
      h.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1],
    );
    assert.ok(h.includes('content="noindex,nofollow"'));
    assert.ok(h.includes('rel="canonical"'));
    assert.ok(!h.includes('href="#"'));
    assert.doesNotMatch(
      h,
      /543 kernel tests|4\.2%|Beta RC1|Ready-to-Manufacture|zero cloud IP leakage/i,
    );
  }
});
test("packaged media is reviewed and CSS font references resolve", () => {
  const files = readdirSync("dist", { recursive: true });
  assert.ok(
    !files.some((f) => /\.jpe?g$/i.test(f)),
    "Imported JPEGs must not ship",
  );
  for (const file of files.filter((f) => f.endsWith(".css"))) {
    const css = readFileSync("dist/" + file, "utf8");
    for (const [, url] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (url.startsWith("data:")) continue;
      assert.ok(
        existsSync(
          url.startsWith("/")
            ? "dist" + url
            : resolve(dirname("dist/" + file), url),
        ),
        file + " font " + url,
      );
    }
  }
  const ledger = JSON.parse(
    readFileSync("../../docs/website/evidence/media-manifest.json", "utf8"),
  );
  // CONCEPT, UNVERIFIED and LOCAL_ONLY entries are staging material, not
  // shipped evidence: their sources are deliberately kept out of the
  // repository, so a clean checkout is expected not to have them.
  const notShipped = new Set(["CONCEPT", "UNVERIFIED", "LOCAL_ONLY"]);
  for (const entry of ledger.filter((e) => !notShipped.has(e.evidenceStatus)))
    assert.ok(existsSync("../../" + entry.source), entry.id + " source exists");
});
test("all internal links and asset references resolve to output", () => {
  for (const p of paths) {
    const h = readFileSync("dist" + p + "index.html", "utf8");
    for (const [, target] of h.matchAll(/(?:href|src)="(\/[^"#?]*)[^\"]*"/g)) {
      assert.ok(
        existsSync(
          "dist" + target + (target.endsWith("/") ? "index.html" : ""),
        ),
        p + " -> " + target,
      );
    }
  }
});
