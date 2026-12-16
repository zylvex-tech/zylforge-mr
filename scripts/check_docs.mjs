#!/usr/bin/env node
/**
 * Product documentation gate (Master Prompt A5, Phase 0).
 *
 * Checks, over the documentation that ships inside the product:
 *   1. every local markdown link resolves
 *   2. every image has non-empty alt text
 *   3. no orphan help article (every bundled .md is linked from a hub page,
 *      another article, or is served by a non-markdown route)
 *   4. no NEW undocumented Tauri IPC command (ratcheted against
 *      docs/generated/undocumented-ipc-baseline.txt)
 *
 * Usage: node scripts/check_docs.mjs [--update-baseline]
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const UPDATE = process.argv.includes("--update-baseline");
const problems = [];

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "target" || name === ".git") continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const HELP_DIR = join(repoRoot, "apps", "desktop", "src", "docs", "help");
const helpFiles = walk(HELP_DIR).filter((f) => f.endsWith(".md"));
const rel = (f) => relative(repoRoot, f).replace(/\\/g, "/");

// 1 + 2: local links resolve, images have alt text
for (const file of helpFiles) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    for (const m of line.matchAll(/!\[([^\]]*)\]\(([^)\s]+)/g)) {
      if (!m[1].trim()) problems.push(`${rel(file)}:${i + 1}: image without alt text (${m[2]})`);
    }
    for (const m of line.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1];
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      const path = target.split("#")[0];
      if (!path.endsWith(".md")) continue; // non-markdown targets are checked by the app tests
      if (!existsSync(resolve(dirname(file), path))) {
        problems.push(`${rel(file)}:${i + 1}: broken link -> ${target}`);
      }
    }
  });
}

// 3: orphan help articles
const referenced = new Set();
const hubSources = walk(join(repoRoot, "apps", "desktop", "src", "components", "help")).filter((f) => f.endsWith(".tsx") && !f.endsWith(".test.tsx"));
for (const file of hubSources) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/\/help\/([a-z0-9-]+)\/([a-z0-9-]+)/g)) referenced.add(`${m[1]}/${m[2]}`);
}
for (const file of helpFiles) {
  const text = readFileSync(file, "utf8");
  for (const m of text.matchAll(/\/help\/([a-z0-9-]+)\/([a-z0-9-]+)/g)) referenced.add(`${m[1]}/${m[2]}`);
}
// topics served by LearningPathPage / other non-markdown routes
const pageServed = new Set(["learning"]);
const orphans = helpFiles
  .map((f) => rel(f).replace(/^apps\/desktop\/src\/docs\/help\//, "").replace(/\.md$/, ""))
  .filter((key) => !referenced.has(key) && !pageServed.has(key.split("/")[0]));
const ORPHAN_BASELINE = join(repoRoot, "docs", "generated", "orphan-help-baseline.txt");
const orphanBaseline = existsSync(ORPHAN_BASELINE)
  ? new Set(readFileSync(ORPHAN_BASELINE, "utf8").split("\n").map((l) => l.trim()).filter(Boolean))
  : new Set();
const newOrphans = orphans.filter((o) => !orphanBaseline.has(o));
if (UPDATE) writeFileSync(ORPHAN_BASELINE, orphans.sort().join("\n") + "\n", "utf8");
for (const o of newOrphans) problems.push(`orphan help article (not linked from any hub/article): ${o}.md`);

// 4: undocumented IPC commands (ratchet)
const mainRs = readFileSync(join(repoRoot, "apps", "desktop", "src-tauri", "src", "main.rs"), "utf8");
const handler = mainRs.match(/invoke_handler\(tauri::generate_handler!\[([\s\S]*?)\]\)/)?.[1] ?? "";
const commands = [...handler.matchAll(/([a-z][a-z0-9_]+),/g)].map((m) => m[1]);
const docCorpus = [
  ...walk(join(repoRoot, "docs")),
  ...walk(HELP_DIR),
].filter((f) => f.endsWith(".md"))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
const undocumented = commands.filter((c) => !docCorpus.includes(c));
const IPC_BASELINE = join(repoRoot, "docs", "generated", "undocumented-ipc-baseline.txt");
const ipcBaseline = existsSync(IPC_BASELINE)
  ? new Set(readFileSync(IPC_BASELINE, "utf8").split("\n").map((l) => l.trim()).filter(Boolean))
  : new Set();
const newUndocumented = undocumented.filter((c) => !ipcBaseline.has(c));
if (UPDATE) writeFileSync(IPC_BASELINE, undocumented.sort().join("\n") + "\n", "utf8");
for (const c of newUndocumented) problems.push(`undocumented IPC command: ${c}`);

console.log(
  `docs gate: ${helpFiles.length} help articles, ${commands.length} IPC commands ` +
    `(${undocumented.length} ratcheted, ${newUndocumented.length} new), ` +
    `${orphans.length} orphans (${newOrphans.length} new).`,
);

if (problems.length > 0) {
  console.error(`DOCS GATE FAILED - ${problems.length} problem(s):`);
  for (const p of problems) console.error("  " + p);
  process.exit(1);
}
console.log("docs gate: PASS");
