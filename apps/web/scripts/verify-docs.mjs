import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
const root = resolve("../..");
const docs = [
  "apps/web/README.md",
  "docs/brand/ASSET_REGISTER.md",
  "docs/website/WEBSITE_IMPLEMENTATION_BASELINE_2026-09-17.md",
  "docs/website/PUBLIC_CLAIM_MATRIX.md",
  "docs/website/LEGACY_REDIRECT_MAP.md",
  "docs/website/ZYLFORGE_WEB_V1_IMPLEMENTATION_REPORT.md",
];
let links = 0;
for (const doc of docs) {
  const file = resolve(root, doc);
  const text = readFileSync(file, "utf8");
  assert.ok(text.startsWith("# "), doc + " title");
  for (const [, target] of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(target)) continue;
    const path = target.split("#")[0];
    assert.ok(existsSync(resolve(dirname(file), path)), doc + " -> " + target);
    links++;
  }
}
const register = readFileSync(
  resolve(root, "docs/brand/ASSET_REGISTER.md"),
  "utf8",
);
const baseline = JSON.parse(
  readFileSync(
    resolve(root, "docs/website/evidence/provisional-logo-inspection.json"),
    "utf8",
  ),
);
for (const asset of baseline.files) {
  assert.ok(register.includes(asset.path));
  assert.ok(register.includes(asset.sha256));
}
for (const term of [
  "PROVISIONAL_LOCAL_RELEASE_CANDIDATE",
  "2026-09-17",
  "Haroon Ahmed Amin",
  "NOT GRANTED",
  "NOT VERIFIED",
  "feat/zylforge-web-v1",
])
  assert.ok(register.includes(term));
/**
 * The claim matrix is checked in two parts, because it now has two revisions.
 *
 * The 2026-09-17 ledger is frozen: exactly 28 rows, 14 columns each, and every
 * row carrying one of the eight website vocabulary values. Those assertions are
 * kept exactly as they were, because that section is the record of what was
 * known at that date and it must not be quietly edited.
 *
 * The 2026-09-28 continuation section is additive and uses the capability-class
 * vocabulary the product-truth brief mandates. It is checked separately and
 * just as strictly: every row must carry a declared class and the declared
 * column count. Adding a class to the vocabulary is therefore a deliberate act
 * that has to be made in both places, which is the point.
 */
const matrix = readFileSync(
  resolve(root, "docs/website/PUBLIC_CLAIM_MATRIX.md"),
  "utf8",
);
const CONTINUATION_HEADING = "## Product-evidence continuation — 2026-09-28";
const [ledgerPart, continuationPart] = matrix.split(CONTINUATION_HEADING);
assert.ok(
  continuationPart,
  "the claim matrix must keep its 2026-09-28 continuation section",
);

const claims = ledgerPart.split("\n").filter((l) => l.startsWith("| CLM-"));
assert.equal(claims.length, 28);
for (const row of claims) {
  assert.equal(row.split("|").length, 14, "Claim row columns");
  assert.match(
    row,
    /\| (AVAILABLE_SERVICE|VERIFIED_DEVELOPMENT|BETA|PREVIEW|PLANNED|RESEARCH|RETIRED|UNVERIFIED) \|/,
  );
}

/** Capability classes declared in the continuation section's vocabulary table. */
const CAPABILITY_CLASSES = [
  "VERIFIED CURRENT CAPABILITY",
  "DEVELOPING CAPABILITY",
  "PLANNED DIRECTION",
  "CONCEPT / RESEARCH",
  "NOT PUBLICLY CLAIMABLE",
  "AVAILABLE HUMAN SERVICE",
];
const continuationClaims = continuationPart
  .split("\n")
  .filter((l) => l.startsWith("| CLM-"));
assert.ok(
  continuationClaims.length > 0,
  "the continuation section must add at least one claim row",
);
for (const row of continuationClaims) {
  assert.equal(row.split("|").length, 10, "Continuation claim row columns");
  const classCell = row.split("|")[4].trim();
  assert.ok(
    CAPABILITY_CLASSES.includes(classCell),
    `Continuation row class must be declared: ${classCell || "(empty)"}`,
  );
  assert.ok(
    continuationPart.includes(`**${classCell}**`),
    `Continuation row uses an undeclared class: ${classCell}`,
  );
}

/**
 * Media documents.
 *
 * These were not checked before, and that is precisely why they drifted.
 * `MEDIA_PAGE_MATRIX.md` described 13 routes while the site built 134, and
 * three of the seven registered motion clips had no call site anywhere in
 * `src/` — the registry asserted a clip existed and nothing rendered it. Every
 * gate stayed green through both. The assertions below make that drift fail
 * loudly instead of silently.
 */
const mediaDocs = [
  "docs/media/MEDIA_PAGE_MATRIX.md",
  "docs/media/MEDIA_GENERATION_BRIEFS.md",
];
for (const doc of mediaDocs) {
  assert.ok(
    readFileSync(resolve(root, doc), "utf8").startsWith("# "),
    doc + " title",
  );
}

const mediaMatrix = readFileSync(
  resolve(root, "docs/media/MEDIA_PAGE_MATRIX.md"),
  "utf8",
);
/**
 * Only rows whose first cell is exactly one backticked route are counted.
 * Grouped rows (`| ` + "`/docs/engineering/*`" + ` | 13 | ...`) and multi-route
 * rows are deliberately skipped — they summarise a family, and asserting a
 * wildcard against a route shape would be a false check.
 */
const matrixRoutes = mediaMatrix
  .split("\n")
  .filter((l) => /^\| `\/[^`]*` \|/.test(l))
  .map((l) => l.split("|")[1].trim().replace(/`/g, ""));
for (const route of matrixRoutes) {
  assert.match(
    route,
    /^\/([a-z0-9-]+\/)*$/,
    `media matrix route cell is not a route: ${route}`,
  );
}
const distinctMatrixRoutes = new Set(matrixRoutes);
assert.ok(
  distinctMatrixRoutes.size >= 80,
  `the media matrix must reconcile the site, not a sample (found ${distinctMatrixRoutes.size} distinct routes)`,
);

/**
 * Every clip in the motion registry must have a call site.
 *
 * This is parsed structurally rather than by searching for a token, and the
 * distinction matters: a first attempt asserted the literal `id="zylcode"` and
 * passed even with the placement deleted, because `HomeRC2.tsx` contains
 * `<h2 id="zylcode">` — an unrelated DOM anchor that satisfied the search. A
 * check that a heading can satisfy is not a check. So the three real placement
 * routes are read directly:
 *
 *   1. `<InlineMotion id="…" />` in any component,
 *   2. a `PAGE_MOTION` entry in `App.tsx`,
 *   3. the `AMBIENT_DARK` / `AMBIENT_LIGHT` constants in `AmbientBackground`.
 */
const appSrc = readFileSync(resolve(root, "apps/web/src/App.tsx"), "utf8");
const ambientSrc = readFileSync(
  resolve(root, "apps/web/src/site/AmbientBackground.tsx"),
  "utf8",
);
const srcDir = resolve(root, "apps/web/src");
const srcText = readdirSync(srcDir, { recursive: true })
  .map(String)
  .filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith("motion-manifest.ts"))
  .map((f) => readFileSync(resolve(srcDir, f), "utf8"))
  .join("\n");
const placed = new Set([
  ...[...srcText.matchAll(/<InlineMotion\b[^>]*?\bid="([a-z0-9-]+)"/g)].map(
    (m) => m[1],
  ),
  ...[...appSrc.matchAll(/^\s{4}id: "([a-z0-9-]+)",$/gm)].map((m) => m[1]),
  ...(ambientSrc.includes("AMBIENT_DARK") ? ["ambient-dark"] : []),
  ...(ambientSrc.includes("AMBIENT_LIGHT") ? ["ambient-light"] : []),
]);

const manifestSrc = readFileSync(
  resolve(root, "apps/web/src/content/motion-manifest.ts"),
  "utf8",
);
const registered = [...manifestSrc.matchAll(/^ {4}id: "([a-z0-9-]+)",$/gm)].map(
  (m) => m[1],
);
assert.ok(registered.length > 0, "the motion registry must declare clips");

const unplaced = registered.filter((clip) => !placed.has(clip));
assert.deepEqual(
  unplaced,
  [],
  `registered motion clips with no call site anywhere in src: ${unplaced.join(", ")}`,
);

console.log(
  `PASS: ${docs.length} documents, ${links} local links, four asset records, ` +
    `${claims.length} frozen claim rows, ${continuationClaims.length} ` +
    `continuation claim rows, ${mediaDocs.length} media documents, ` +
    `${distinctMatrixRoutes.size} distinct matrix routes and ${registered.length} placed motion clips checked.`,
);
