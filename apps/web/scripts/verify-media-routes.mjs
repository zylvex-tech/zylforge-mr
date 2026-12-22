/**
 * Media packaging gate.
 *
 * The original version asserted only that the homepage Job Pack illustration
 * exists in the output. That is half the property: an asset can be copied into
 * `dist` and referenced by nothing, which is dead weight a visitor still pays
 * for — the same class of defect as a registered motion clip with no call site.
 *
 * This checks both halves, and reads the reference out of the **built HTML**
 * rather than out of `src`, because a reference that survives into the output is
 * what matters. A path that only appears in a content module the renderer
 * ignores would pass a source check and fail a visitor.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

const outputDir = process.env.ZF_OUTPUT_DIR || "dist";

/** Every built HTML document, so "referenced" means referenced to a visitor. */
function builtPages(dir = outputDir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (entry.name === "assets") continue;
      builtPages(resolve(dir, entry.name), out);
    } else if (entry.name === "index.html") out.push(resolve(dir, entry.name));
  }
  return out;
}

test("homepage Job Pack illustration is packaged and referenced", () => {
  const asset = "media/generated/job-pack-hero-editorial-v2.webp";
  assert.ok(
    existsSync(`${outputDir}/${asset}`),
    `The Job Pack hero image must be included in the production output (${asset}).`,
  );

  const pages = builtPages();
  // Without this, an empty `dist` would make the reference check below pass by
  // finding nothing to search.
  assert.ok(
    pages.length > 100,
    `only ${pages.length} built pages found — the reference check below would ` +
      "be vacuous",
  );

  const referencing = pages.filter((p) =>
    readFileSync(p, "utf8").includes(asset),
  );
  assert.ok(
    referencing.length > 0,
    `${asset} is packaged but no built page references it — either it is dead ` +
      "weight in the build, or the reference was dropped from the page",
  );
});
