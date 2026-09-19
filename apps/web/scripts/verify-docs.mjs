import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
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
const matrix = readFileSync(
  resolve(root, "docs/website/PUBLIC_CLAIM_MATRIX.md"),
  "utf8",
);
const claims = matrix.split("\n").filter((l) => l.startsWith("| CLM-"));
assert.equal(claims.length, 28);
for (const row of claims) {
  assert.equal(row.split("|").length, 14, "Claim row columns");
  assert.match(
    row,
    /\| (AVAILABLE_SERVICE|VERIFIED_DEVELOPMENT|BETA|PREVIEW|PLANNED|RESEARCH|RETIRED|UNVERIFIED) \|/,
  );
}
console.log(
  `PASS: ${docs.length} documents, ${links} local links, four asset records and 28 claim rows checked.`,
);
