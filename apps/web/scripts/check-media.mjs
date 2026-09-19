import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const baseline = JSON.parse(
  readFileSync(
    "../../docs/website/evidence/provisional-logo-inspection.json",
    "utf8",
  ),
);
for (const file of baseline.files) {
  const data = readFileSync("../../" + file.path);
  assert.equal(
    createHash("sha256").update(data).digest("hex"),
    file.sha256,
    file.file + " source changed",
  );
  const svg = data.toString();
  assert.doesNotMatch(
    svg,
    /<(?:script|foreignObject|image|iframe|object|embed)\b|\bon\w+\s*=|<!DOCTYPE|<!ENTITY|(?:href|src)\s*=\s*["'](?!#)|data:|javascript:|<metadata/i,
  );
  for (const match of svg.matchAll(/url\((.*?)\)/g))
    assert.ok(match[1].startsWith("#"), "External SVG resource");
  assert.match(svg, /viewBox="0 0 (380|64) 64"/);
  assert.match(svg, /aria-label="[^"]+"/);
}
for (const file of baseline.jpegBaseline.filter((file) =>
  existsSync(file.path),
))
  assert.equal(
    createHash("sha256").update(readFileSync(file.path)).digest("hex"),
    file.sha256,
    file.path + " changed",
  );
console.log(
  "PASS: four unchanged SVGs are passive and accessible; " +
    baseline.jpegBaseline.filter((file) => existsSync(file.path)).length +
    " present imported JPEG hashes unchanged (untracked JPEGs are not build dependencies).",
);
