#!/usr/bin/env node
/**
 * Production-stub scan (Phase 0 gate).
 * Fails on:
 *   - todo!()/unimplemented!() in production Rust (comments excluded)
 *   - focused tests (.only) that would silently skip the rest of a suite
 *   - empty placeholder assertions (expect(true).toBe(true))
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "target" || name === ".git") continue;
    const full = join(dir, name);
    const s = statSync(full);
    if (s.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => (line.trimStart().startsWith("//") ? "" : line))
    .join("\n");
}

for (const root of ["crates", join("apps", "desktop", "src-tauri", "src")]) {
  for (const file of walk(join(repoRoot, root)).filter((f) => f.endsWith(".rs"))) {
    const lines = stripComments(readFileSync(file, "utf8")).split("\n");
    lines.forEach((line, i) => {
      if (/\b(todo!|unimplemented!)\(/.test(line)) {
        problems.push(`${relative(repoRoot, file)}:${i + 1}: ${line.trim()}`);
      }
    });
  }
}

for (const file of walk(join(repoRoot, "apps", "desktop", "src")).filter((f) => /\.test\.(ts|tsx)$/.test(f))) {
  const lines = readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (/\b(it|test|describe)\.only\(/.test(line)) problems.push(`${relative(repoRoot, file)}:${i + 1}: focused test (${line.trim()})`);
    if (/expect\(true\)\.toBe\(true\)/.test(line)) problems.push(`${relative(repoRoot, file)}:${i + 1}: placeholder assertion`);
  });
}

if (problems.length > 0) {
  console.error(`STUB SCAN FAILED - ${problems.length} problem(s):`);
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log("stub scan: PASS (0 production stubs, 0 focused tests, 0 placeholder assertions)");
